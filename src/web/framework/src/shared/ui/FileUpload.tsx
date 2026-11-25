import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { Upload, X } from 'lucide-react'
import { cn } from '@/shared/lib'
import { IconButton } from './IconButton'
import { Typography } from './Typography'

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept) return true
  return accept.split(',').some((pattern) => {
    const trimmed = pattern.trim().toLowerCase()
    if (!trimmed) return true
    if (trimmed.startsWith('.')) return file.name.toLowerCase().endsWith(trimmed)
    if (trimmed.endsWith('/*')) return file.type.startsWith(trimmed.slice(0, -1))
    return file.type.toLowerCase() === trimmed
  })
}

export interface FileUploadProps {
  /** Same semantics as `<input accept>` - comma-separated extensions and/or MIME types/patterns. */
  accept?: string
  multiple?: boolean
  maxSizeBytes?: number
  disabled?: boolean
  /** Files the caller has already accepted - rendered as removable chips below the dropzone. */
  selectedFiles?: File[]
  onFilesSelected: (files: File[]) => void
  onRemoveFile?: (index: number) => void
  /** e.g. "PDF, DOCX, ZIP up to 50MB" - shown under the dropzone label. */
  hint?: string
  /** Accessible name for the dropzone button and hidden file input - defaults to the generic
   *  "Upload file" translation. Override this when a page renders more than one `FileUpload` (e.g.
   *  a main document plus an optional companion attachment), so `getByLabelText`/screen readers
   *  can tell them apart - the default label is otherwise identical across every instance. */
  label?: string
  className?: string
}

/**
 * The one reusable drag-and-drop/click-to-browse file picker, so it's ready to be shared by
 * every future upload flow instead of getting hand-rolled per page. Purely a selection/
 * validation UI: it never uploads anything itself - the caller owns the actual upload mutation
 * and any progress state.
 */
export function FileUpload({
  accept,
  multiple = false,
  maxSizeBytes,
  disabled = false,
  selectedFiles,
  onFilesSelected,
  onRemoveFile,
  hint,
  label,
  className,
}: Readonly<FileUploadProps>) {
  const { t } = useTranslation()
  const accessibleLabel = label ?? t('common.fileUpload.label', 'Upload file')
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  function processFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return
    const files = Array.from(fileList)

    const tooLarge = maxSizeBytes ? files.find((file) => file.size > maxSizeBytes) : undefined
    if (tooLarge) {
      setError(t('common.fileUpload.tooLarge', '{{name}} is too large.', { name: tooLarge.name }))
      return
    }

    const rejected = files.find((file) => !matchesAccept(file, accept))
    if (rejected) {
      setError(
        t('common.fileUpload.unsupportedType', '{{name}} is not a supported file type.', {
          name: rejected.name,
        }),
      )
      return
    }

    setError(null)
    onFilesSelected(multiple ? files : [files[0]])
  }

  function openPicker() {
    if (!disabled) inputRef.current?.click()
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {/* A real <button>, not a div with role="button": Enter/Space activation, disabled
          semantics and focus behaviour all come for free, and the file <input> moves out to a
          sibling below because an interactive control can't be nested inside a button. */}
      <button
        type="button"
        disabled={disabled}
        aria-label={accessibleLabel}
        onClick={openPicker}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setIsDragging(false)
          if (!disabled) processFiles(event.dataTransfer.files)
        }}
        className={cn(
          'flex flex-col items-center gap-2 rounded-md border-2 border-dashed border-input bg-input/40 px-6 py-8 text-center transition-colors',
          !disabled && 'cursor-pointer hover:border-primary/60 hover:bg-input/60',
          isDragging && 'border-primary bg-primary/10',
          disabled && 'cursor-not-allowed opacity-50',
        )}
      >
        <Upload className="size-6 text-muted-foreground" aria-hidden />
        <Typography variant="body">
          {multiple
            ? t('common.fileUpload.promptMultiple', 'Drag and drop files here, or click to browse')
            : t('common.fileUpload.prompt', 'Drag and drop a file here, or click to browse')}
        </Typography>
        {hint && (
          <Typography variant="hint" className="text-muted-foreground">
            {hint}
          </Typography>
        )}
      </button>

      <input
        ref={inputRef}
        type="file"
        aria-label={accessibleLabel}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          processFiles(event.target.files)
          event.target.value = ''
        }}
        className="sr-only"
      />

      {error && (
        <Typography variant="hint" className="text-destructive">
          {error}
        </Typography>
      )}

      {selectedFiles && selectedFiles.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {selectedFiles.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-1.5"
            >
              <Typography variant="body" className="truncate">
                {file.name}
              </Typography>
              {onRemoveFile && (
                <IconButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={t('common.fileUpload.remove', 'Remove {{name}}', { name: file.name })}
                  onClick={() => onRemoveFile(index)}
                >
                  <X className="size-4" aria-hidden />
                </IconButton>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
