import { type RefCallback, useCallback, useRef, useState } from 'react'

import { Button, FormAlert } from '@shared/components/ui'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { useOpenAttachment } from '../hooks/useOpenAttachment'
import type {
  AttachmentMediaType,
  AttachmentRef,
} from '../services/complaintsApi'
import { attachmentErrorMessage, isSafeLink } from '../utils/attachmentLink'

const { attachment: content } = COMPLAINTS_CONTENT

/** A document downloads (the storage answers it as an attachment), so the page stays. */
const download = (url: string) => {
  const link = document.createElement('a')
  link.href = url
  link.rel = 'noopener noreferrer'
  document.body.append(link)
  link.click()
  link.remove()
}

interface MediaProps {
  url: string
  focusRef: RefCallback<HTMLElement>
  mediaType: Exclude<AttachmentMediaType, 'document'>
  personName: string
  /** The link lasts 5 minutes: past it, the file no longer loads. */
  onExpired: () => void
  /** Asks for a fresh link: the one shown may have expired by the time of the click. */
  onFullSize: () => void
  isOpening: boolean
}

/** The opened file, in place of the button. */
const AttachmentMedia = ({
  url,
  focusRef,
  mediaType,
  personName,
  onExpired,
  onFullSize,
  isOpening,
}: MediaProps) => {
  if (mediaType === 'audio') {
    return (
      // The person's own WhatsApp recording: there are no captions to offer.
      // eslint-disable-next-line jsx-a11y/media-has-caption
      <audio ref={focusRef} controls src={url} onError={onExpired}>
        <a href={url}>{content.open.audio}</a>
      </audio>
    )
  }
  if (mediaType === 'video') {
    return (
      // eslint-disable-next-line jsx-a11y/media-has-caption -- the person's own video: no captions exist
      <video
        ref={focusRef}
        controls
        src={url}
        onError={onExpired}
        className='max-h-80 w-full rounded-lg bg-slate-900'
      >
        <a href={url}>{content.open.video}</a>
      </video>
    )
  }
  return (
    <figure className='flex flex-col gap-2'>
      <img
        src={url}
        alt={content.imageAlt(personName)}
        onError={onExpired}
        className='max-h-80 w-auto rounded-lg object-contain'
      />
      <button
        ref={focusRef}
        type='button'
        aria-disabled={isOpening || undefined}
        onClick={() => !isOpening && onFullSize()}
        className='text-purple-dark inline-flex min-h-11 items-center self-start text-sm font-semibold underline underline-offset-2 aria-disabled:cursor-wait sm:min-h-0'
      >
        {isOpening ? (
          content.opening
        ) : (
          <>
            {content.fullSize} <span className='sr-only'>{content.newTab}</span>
          </>
        )}
      </button>
    </figure>
  )
}

/**
 * The control in focus is about to go (the button on opening, the file on expiring): its
 * replacement takes the focus, or it would fall back to the top of the page. Only if the focus was
 * still here: the person may have moved on to the reply while the link came.
 */
const useFocusHandOver = () => {
  const areaRef = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef(false)
  const handOverFocus = () => {
    pendingFocus.current =
      areaRef.current?.contains(document.activeElement) ?? false
  }
  const takeFocus = useCallback((node: HTMLElement | null) => {
    if (node && pendingFocus.current) {
      pendingFocus.current = false
      node.focus()
    }
  }, [])
  return { areaRef, handOverFocus, takeFocus }
}

/**
 * The tab opens on the click itself: one opened once the answer arrives is blocked as a pop-up.
 * It starts blank and gets the address after: cut its `opener` first, or the storage page could
 * send the panel elsewhere (reverse tabnabbing).
 */
const openInNewTab = (
  request: (handlers: {
    onSuccess: (link: { url: string }) => void
    onError: () => void
  }) => void,
  onRefused: () => void
) => {
  const tab = window.open('', '_blank')
  if (!tab) {
    onRefused()
    return
  }
  tab.opener = null
  request({
    onSuccess: ({ url }) => {
      if (isSafeLink(url)) {
        tab.location.href = url
      } else {
        tab.close()
        onRefused()
      }
    },
    onError: () => tab.close(),
  })
}

interface OpenableAttachmentProps {
  complaintId: string
  attachment: AttachmentRef
  personName: string
}

const OpenableAttachment = ({
  complaintId,
  attachment: { id, mediaType },
  personName,
}: OpenableAttachmentProps) => {
  const open = useOpenAttachment(complaintId, id)
  const [url, setUrl] = useState<string>()
  const [notice, setNotice] = useState({ text: '', isError: false })
  const { areaRef, handOverFocus, takeFocus } = useFocusHandOver()

  const onOpen = () => {
    setNotice({ text: '', isError: false })
    open.mutate(undefined, {
      onSuccess: link => {
        if (!isSafeLink(link.url)) {
          setNotice({ text: content.failed, isError: true })
        } else if (mediaType === 'document') {
          download(link.url)
          setNotice({ text: content.downloading, isError: false })
        } else {
          handOverFocus()
          setUrl(link.url)
        }
      },
    })
  }

  const failure =
    (open.isError && attachmentErrorMessage(open.error)) ||
    (notice.isError && notice.text) ||
    undefined

  return (
    <div ref={areaRef} className='flex flex-col items-start gap-3'>
      <p>{content.sent[mediaType]}</p>
      {url && mediaType !== 'document' ? (
        <AttachmentMedia
          url={url}
          focusRef={takeFocus}
          mediaType={mediaType}
          personName={personName}
          isOpening={open.isPending}
          onFullSize={() => {
            setNotice({ text: '', isError: false })
            openInNewTab(
              handlers => open.mutate(undefined, handlers),
              () => setNotice({ text: content.failed, isError: true })
            )
          }}
          onExpired={() => {
            handOverFocus()
            setUrl(undefined)
            setNotice({ text: content.expired, isError: true })
          }}
        />
      ) : (
        <Button
          ref={takeFocus}
          variant='secondary'
          onClick={onOpen}
          isLoading={open.isPending}
          loadingText={content.opening}
        >
          {content.open[mediaType]}
        </Button>
      )}
      <FormAlert message={failure} />
      {/* Always in the page: a live region that appears with its text is often not announced. */}
      <p
        role='status'
        className={
          notice.text && !notice.isError ? 'text-sm text-slate-600' : 'sr-only'
        }
      >
        {notice.isError ? '' : notice.text}
      </p>
    </div>
  )
}

interface ConversationAttachmentProps {
  complaintId: string
  /** Missing on a file stored before attachments could be opened. */
  attachment?: AttachmentRef
  personName: string
}

/** A file the person sent. The link is asked for on the click, never ahead: each one is logged. */
export const ConversationAttachment = ({
  attachment,
  ...props
}: ConversationAttachmentProps) =>
  attachment ? (
    <OpenableAttachment attachment={attachment} {...props} />
  ) : (
    <p className='text-slate-600 italic'>{content.old}</p>
  )
