import * as Sentry from '@sentry/react'
import type { ExhaustiveDataCollection } from '@sentry/react'
import { isPanelPath } from '@shared/data/routes'

const IDENTIFYING_HEADERS = {
  deny: ['forwarded', '-ip', 'remote-', 'via', '-user'],
}

// Since Sentry 11, whatever is not configured here is collected (IP, cookies, HTTP bodies). The
// panel's bodies carry complaints about people's health, and its address carries the account
// search (a name or an e-mail), so neither leaves the browser. `satisfies` fails the type-check
// when a new SDK version brings a category, so it is decided before it starts being collected.
export const DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: IDENTIFYING_HEADERS, response: IDENTIFYING_HEADERS },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  frameContextLines: 5,
} satisfies ExhaustiveDataCollection

const BROWSER_EXTENSION_SCHEMES = ['chrome-extension://', 'moz-extension://']

const EXTERNAL_SCRIPT_ORIGINS = [
  'google-analytics.com',
  'googletagmanager.com',
  'doubleclick.net',
  'facebook.com',
  'facebook.net',
]

function isExternalOrigin(filename: string): boolean {
  try {
    const { hostname } = new URL(filename)
    const host = hostname.toLowerCase()
    return EXTERNAL_SCRIPT_ORIGINS.some(
      origin => host === origin || host.endsWith('.' + origin)
    )
  } catch {
    return false
  }
}

const isOutsideApp = (filename: string) =>
  BROWSER_EXTENSION_SCHEMES.some(scheme => filename.startsWith(scheme)) ||
  isExternalOrigin(filename)

type SampleRateVariable =
  | 'VITE_SENTRY_TRACES_SAMPLE_RATE'
  | 'VITE_SENTRY_REPLAYS_SESSION_SAMPLE_RATE'
  | 'VITE_SENTRY_REPLAYS_ON_ERROR_SAMPLE_RATE'

/**
 * A rate from 0 to 1. 0 is a rate ("sample nothing"), not a missing value: `Number(x) || fallback`
 * turned it into the fallback. A value outside 0 to 1 keeps the fallback, with a warning, instead
 * of breaking the app over its own monitoring.
 */
function sampleRate(variable: SampleRateVariable, fallback: number): number {
  const raw = import.meta.env[variable]
  if (raw === undefined || raw.trim() === '') return fallback
  const rate = Number(raw)
  if (Number.isFinite(rate) && rate >= 0 && rate <= 1) return rate
  // eslint-disable-next-line no-console
  console.warn(
    `${variable}="${raw}" is not a rate from 0 to 1; using ${fallback}.`
  )
  return fallback
}

export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN
  const environment = import.meta.env.VITE_SENTRY_ENVIRONMENT || 'production'

  if (!dsn) {
    // eslint-disable-next-line no-console
    console.warn('Sentry DSN not configured')
    return
  }

  Sentry.init({
    dsn,
    environment,
    dataCollection: DATA_COLLECTION,
    integrations: [
      Sentry.browserTracingIntegration(),
      // The panel shows health data about real people: its screen is never recorded. It is only
      // reached by typing the address (a full page load), so checking at start-up is enough.
      ...(isPanelPath(window.location.pathname)
        ? []
        : [
            Sentry.replayIntegration({
              maskAllText: true,
              blockAllMedia: true,
            }),
          ]),
    ],

    tracesSampleRate: sampleRate('VITE_SENTRY_TRACES_SAMPLE_RATE', 1),
    replaysSessionSampleRate: sampleRate(
      'VITE_SENTRY_REPLAYS_SESSION_SAMPLE_RATE',
      0.1
    ),
    replaysOnErrorSampleRate: sampleRate(
      'VITE_SENTRY_REPLAYS_ON_ERROR_SAMPLE_RATE',
      1
    ),

    // Drops what is not the app's: browser extensions and third-party scripts. Sentry orders the
    // values from cause to thrown error, and the frames from caller to thrower: the last of each
    // is where the error came from. Any other frame would drop app errors called by a script.
    beforeSend(event) {
      const values = event.exception?.values ?? []
      const frames = values[values.length - 1]?.stacktrace?.frames ?? []
      const filenames = frames.flatMap(frame =>
        frame.filename ? [frame.filename] : []
      )
      const origin = filenames[filenames.length - 1]

      if (origin && isOutsideApp(origin)) return null

      return event
    },
  })
}
