import * as Sentry from '@sentry/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DATA_COLLECTION, initSentry } from '../sentry'

vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  browserTracingIntegration: vi.fn(() => 'browserTracingIntegration'),
  replayIntegration: vi.fn(() => 'replayIntegration'),
}))

describe('initSentry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('VITE_SENTRY_DSN', '')

    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('does not call Sentry.init when no DSN is configured', () => {
    initSentry()

    expect(Sentry.init).not.toHaveBeenCalled()

    expect(console.warn).toHaveBeenCalledWith('Sentry DSN not configured')
  })

  it('calls Sentry.init with the configured DSN and environment', () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://key@example.ingest.sentry.io/1')
    vi.stubEnv('VITE_SENTRY_ENVIRONMENT', 'staging')

    initSentry()

    expect(Sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: 'https://key@example.ingest.sentry.io/1',
        environment: 'staging',
      })
    )
  })

  it('defaults environment to production when unset', () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://key@example.ingest.sentry.io/1')
    vi.stubEnv('VITE_SENTRY_ENVIRONMENT', '')

    initSentry()

    expect(Sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({ environment: 'production' })
    )
  })

  describe('sample rates', () => {
    const DSN = 'https://key@example.ingest.sentry.io/1'
    const RATES = {
      tracesSampleRate: 'VITE_SENTRY_TRACES_SAMPLE_RATE',
      replaysSessionSampleRate: 'VITE_SENTRY_REPLAYS_SESSION_SAMPLE_RATE',
      replaysOnErrorSampleRate: 'VITE_SENTRY_REPLAYS_ON_ERROR_SAMPLE_RATE',
    } as const

    const initWith = (rates: Partial<Record<keyof typeof RATES, string>>) => {
      vi.stubEnv('VITE_SENTRY_DSN', DSN)
      for (const option of Object.keys(RATES) as (keyof typeof RATES)[])
        vi.stubEnv(RATES[option], rates[option] ?? '')
      initSentry()
      return vi.mocked(Sentry.init).mock.calls[0][0]
    }

    it('turns sampling off with 0, which is a rate and not a missing value', () => {
      expect(
        initWith({
          tracesSampleRate: '0',
          replaysSessionSampleRate: '0',
          replaysOnErrorSampleRate: '0',
        })
      ).toEqual(
        expect.objectContaining({
          tracesSampleRate: 0,
          replaysSessionSampleRate: 0,
          replaysOnErrorSampleRate: 0,
        })
      )
    })

    it('uses the configured rate', () => {
      expect(initWith({ tracesSampleRate: '0.25' })).toEqual(
        expect.objectContaining({ tracesSampleRate: 0.25 })
      )
    })

    it('uses the defaults, without a warning, when nothing is configured', () => {
      expect(initWith({})).toEqual(
        expect.objectContaining({
          tracesSampleRate: 1,
          replaysSessionSampleRate: 0.1,
          replaysOnErrorSampleRate: 1,
        })
      )
      expect(console.warn).not.toHaveBeenCalled()
    })

    it.each(['abc', '5', '-0.1'])(
      'keeps the default and warns when the rate is %s, outside 0 to 1',
      value => {
        expect(initWith({ replaysSessionSampleRate: value })).toEqual(
          expect.objectContaining({ replaysSessionSampleRate: 0.1 })
        )
        expect(console.warn).toHaveBeenCalledWith(
          expect.stringContaining('VITE_SENTRY_REPLAYS_SESSION_SAMPLE_RATE')
        )
      }
    )
  })

  describe('beforeSend filter', () => {
    function getBeforeSend(): (
      event: Sentry.ErrorEvent,
      hint: Sentry.EventHint
    ) => Sentry.ErrorEvent | null {
      vi.stubEnv('VITE_SENTRY_DSN', 'https://key@example.ingest.sentry.io/1')
      initSentry()
      const call = vi.mocked(Sentry.init).mock.calls[0]?.[0]
      return call!.beforeSend as never
    }

    const exception = (filenames: string[]) => ({
      stacktrace: { frames: filenames.map(filename => ({ filename })) },
    })

    // Sentry's order: the cause first and the thrown error last; in a stack, the caller first
    // and the frame that threw last.
    const errorEvent = (...values: ReturnType<typeof exception>[]) =>
      ({ exception: { values } }) as unknown as Sentry.ErrorEvent

    const APP = 'https://faladoria-web.vercel.app/assets/index.js'
    const GTM = 'https://www.googletagmanager.com/gtm.js'

    it.each([
      'chrome-extension://abc/content.js',
      'moz-extension://abc/content.js',
      GTM,
      'https://connect.facebook.net/en_US/fbevents.js',
    ])('drops errors thrown outside the app (%s)', filename => {
      const beforeSend = getBeforeSend()

      expect(beforeSend(errorEvent(exception([filename])), {})).toBeNull()
    })

    it.each([APP, 'https://notfacebook.com/assets/index.js'])(
      'keeps errors thrown by any other script (%s)',
      filename => {
        const beforeSend = getBeforeSend()
        const event = errorEvent(exception([filename]))

        expect(beforeSend(event, {})).toBe(event)
      }
    )

    it('keeps app errors called by a third-party script', () => {
      const beforeSend = getBeforeSend()
      const event = errorEvent(exception([GTM, APP]))

      expect(beforeSend(event, {})).toBe(event)
    })

    it('drops third-party errors called by app code', () => {
      const beforeSend = getBeforeSend()

      expect(beforeSend(errorEvent(exception([APP, GTM])), {})).toBeNull()
    })

    it('judges a chained error by the thrown one, not by its cause', () => {
      const beforeSend = getBeforeSend()
      const appWithExternalCause = errorEvent(
        exception([GTM]),
        exception([APP])
      )
      const externalWithAppCause = errorEvent(
        exception([APP]),
        exception([GTM])
      )

      expect(beforeSend(appWithExternalCause, {})).toBe(appWithExternalCause)
      expect(beforeSend(externalWithAppCause, {})).toBeNull()
    })

    it('keeps events with no stack frames at all', () => {
      const beforeSend = getBeforeSend()
      const event = {} as Sentry.ErrorEvent

      expect(beforeSend(event, {})).toBe(event)
    })
  })

  describe('session replay', () => {
    const integrationsOfInit = () => {
      const [options] = vi.mocked(Sentry.init).mock.calls[0]
      return options?.integrations
    }

    afterEach(() => {
      window.history.replaceState({}, '', '/')
    })

    it('records the public site, masked', () => {
      vi.stubEnv('VITE_SENTRY_DSN', 'https://key@example.ingest.sentry.io/1')

      initSentry()

      expect(integrationsOfInit()).toContain('replayIntegration')
      expect(Sentry.replayIntegration).toHaveBeenCalledWith({
        maskAllText: true,
        blockAllMedia: true,
      })
    })

    it('never records the panel, where health data about real people is on screen', () => {
      vi.stubEnv('VITE_SENTRY_DSN', 'https://key@example.ingest.sentry.io/1')
      window.history.replaceState({}, '', '/dashboard/entrar')

      initSentry()

      expect(integrationsOfInit()).not.toContain('replayIntegration')
      expect(Sentry.replayIntegration).not.toHaveBeenCalled()
      expect(integrationsOfInit()).toContain('browserTracingIntegration')
    })
  })

  describe('data collection', () => {
    it('sends the restrictive dataCollection to Sentry.init', () => {
      vi.stubEnv('VITE_SENTRY_DSN', 'https://key@example.ingest.sentry.io/1')

      initSentry()

      expect(Sentry.init).toHaveBeenCalledWith(
        expect.objectContaining({ dataCollection: DATA_COLLECTION })
      )
    })

    it('keeps personal data in the browser: user, cookies, bodies and the address search', () => {
      expect(DATA_COLLECTION.userInfo).toBe(false)
      expect(DATA_COLLECTION.cookies).toBe(false)
      expect(DATA_COLLECTION.httpBodies).toEqual([])
      expect(DATA_COLLECTION.urlQueryParams).toBe(false)
      expect(DATA_COLLECTION.stackFrameVariables).toBe(false)
    })

    it('strips identifying headers in both directions', () => {
      const identifying = ['forwarded', '-ip', 'remote-', 'via', '-user']

      for (const rule of [
        DATA_COLLECTION.httpHeaders.request,
        DATA_COLLECTION.httpHeaders.response,
      ]) {
        expect(rule.deny).toEqual(expect.arrayContaining(identifying))
      }
    })

    it('turns no category fully on', () => {
      const fullyOn: string[] = []
      const walk = (value: unknown, path: string) => {
        if (value === true) fullyOn.push(path)
        else if (value && typeof value === 'object' && !Array.isArray(value))
          for (const [key, inner] of Object.entries(value))
            walk(inner, `${path}.${key}`)
      }

      walk(DATA_COLLECTION, '')

      expect(fullyOn).toEqual([])
    })
  })
})
