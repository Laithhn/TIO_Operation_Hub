import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/shared/i18n'
import { FileUpload } from './FileUpload'

function makeFile(name: string, sizeBytes: number, type: string) {
  const file = new File([new Uint8Array(sizeBytes)], name, { type })
  return file
}

describe('FileUpload', () => {
  it('renders the dropzone prompt and an optional hint', () => {
    render(<FileUpload onFilesSelected={() => {}} hint="PDF up to 50MB" />)

    expect(screen.getByText(/drag and drop a file here/i)).toBeInTheDocument()
    expect(screen.getByText('PDF up to 50MB')).toBeInTheDocument()
  })

  it('uses a caller-supplied label instead of the generic default, on both the button and input', () => {
    render(<FileUpload onFilesSelected={() => {}} label="Upload floor plan" />)

    expect(screen.getByRole('button', { name: 'Upload floor plan' })).toBeInTheDocument()
    expect(screen.getByLabelText('Upload floor plan', { selector: 'input' })).toBeInTheDocument()
  })

  it('accepts a file picked via the hidden input', async () => {
    const user = userEvent.setup()
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} accept=".pdf" />)

    const file = makeFile('report.pdf', 1024, 'application/pdf')
    const input = screen.getByLabelText(/upload file/i, { selector: 'input' })
    await user.upload(input, file)

    expect(onFilesSelected).toHaveBeenCalledWith([file])
  })

  it('shows the multi-file prompt and passes every selected file through when `multiple`', async () => {
    const user = userEvent.setup()
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} multiple />)

    expect(screen.getByText(/drag and drop files here/i)).toBeInTheDocument()

    const fileA = makeFile('a.pdf', 1024, 'application/pdf')
    const fileB = makeFile('b.pdf', 1024, 'application/pdf')
    const input = screen.getByLabelText(/upload file/i, { selector: 'input' })
    await user.upload(input, [fileA, fileB])

    expect(onFilesSelected).toHaveBeenCalledWith([fileA, fileB])
  })

  it('keeps only the first file when not `multiple`, even if several are picked at once', async () => {
    const user = userEvent.setup()
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} />)

    const fileA = makeFile('a.pdf', 1024, 'application/pdf')
    const fileB = makeFile('b.pdf', 1024, 'application/pdf')
    const input = screen.getByLabelText(/upload file/i, { selector: 'input' })
    await user.upload(input, [fileA, fileB])

    expect(onFilesSelected).toHaveBeenCalledWith([fileA])
  })

  it('rejects a file that does not match `accept` without calling onFilesSelected', async () => {
    // applyAccept: false - the native `accept` attribute would otherwise make user-event mimic
    // the OS file dialog's own filtering, silently dropping the file before it ever reaches our
    // component. This test exercises FileUpload's own `matchesAccept` validation, not the
    // browser's redundant native filtering.
    const user = userEvent.setup({ applyAccept: false })
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} accept=".pdf" />)

    const file = makeFile('photo.png', 1024, 'image/png')
    const input = screen.getByLabelText(/upload file/i, { selector: 'input' })
    await user.upload(input, file)

    expect(onFilesSelected).not.toHaveBeenCalled()
    expect(await screen.findByText(/not a supported file type/i)).toBeInTheDocument()
  })

  it('rejects a file larger than maxSizeBytes without calling onFilesSelected', async () => {
    const user = userEvent.setup()
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} maxSizeBytes={10} />)

    const file = makeFile('big.pdf', 1024, 'application/pdf')
    const input = screen.getByLabelText(/upload file/i, { selector: 'input' })
    await user.upload(input, file)

    expect(onFilesSelected).not.toHaveBeenCalled()
    expect(await screen.findByText(/too large/i)).toBeInTheDocument()
  })

  it('renders selected files as removable chips', async () => {
    const user = userEvent.setup()
    const onRemoveFile = vi.fn()
    const file = makeFile('report.pdf', 1024, 'application/pdf')
    render(
      <FileUpload onFilesSelected={() => {}} selectedFiles={[file]} onRemoveFile={onRemoveFile} />,
    )

    expect(screen.getByText('report.pdf')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /remove report\.pdf/i }))
    expect(onRemoveFile).toHaveBeenCalledWith(0)
  })

  it('does not open the picker when disabled', () => {
    render(<FileUpload onFilesSelected={() => {}} disabled />)

    expect(screen.getByRole('button', { name: /upload file/i })).toBeDisabled()
  })

  it('opens the picker via Enter/Space, and ignores other keys', async () => {
    // Real <button> now, so Enter/Space activation is native browser behaviour rather than a
    // hand-rolled onKeyDown - user-event (unlike a raw fireEvent.keyDown) actually simulates that
    // native click-on-activation-key behaviour, which is what this test exercises.
    // Mocked (not just spied) so the real click doesn't dispatch a bubbling DOM event back up
    // into the dropzone's own onClick handler, which would call openPicker again itself.
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const user = userEvent.setup()
    render(<FileUpload onFilesSelected={() => {}} />)
    const dropzone = screen.getByRole('button', { name: /upload file/i })
    dropzone.focus()

    await user.keyboard('a')
    expect(clickSpy).not.toHaveBeenCalled()

    await user.keyboard('{Enter}')
    expect(clickSpy).toHaveBeenCalledTimes(1)

    await user.keyboard(' ')
    expect(clickSpy).toHaveBeenCalledTimes(2)

    clickSpy.mockRestore()
  })

  it('cannot be focused or activated via keyboard when disabled', async () => {
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const user = userEvent.setup()
    render(<FileUpload onFilesSelected={() => {}} disabled />)

    // A disabled native <button> is skipped in tab order entirely - the browser guarantee this
    // relies on instead of a hand-rolled tabIndex/aria-disabled check.
    await user.tab()
    expect(screen.getByRole('button', { name: /upload file/i })).not.toHaveFocus()
    expect(clickSpy).not.toHaveBeenCalled()

    clickSpy.mockRestore()
  })

  it('shows the dragging style on dragOver and clears it on dragLeave, when enabled', () => {
    render(<FileUpload onFilesSelected={() => {}} />)
    const dropzone = screen.getByRole('button', { name: /upload file/i })

    fireEvent.dragOver(dropzone)
    expect(dropzone).toHaveClass('border-primary', 'bg-primary/10')

    fireEvent.dragLeave(dropzone)
    expect(dropzone).not.toHaveClass('border-primary')
  })

  it('does not show the dragging style on dragOver when disabled', () => {
    render(<FileUpload onFilesSelected={() => {}} disabled />)
    const dropzone = screen.getByRole('button', { name: /upload file/i })

    fireEvent.dragOver(dropzone)

    expect(dropzone).not.toHaveClass('border-primary')
  })

  it('accepts a dropped file that matches accept, clearing the dragging style', () => {
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} accept=".pdf" />)
    const dropzone = screen.getByRole('button', { name: /upload file/i })
    const file = makeFile('report.pdf', 1024, 'application/pdf')

    fireEvent.dragOver(dropzone)
    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } })

    expect(onFilesSelected).toHaveBeenCalledWith([file])
    expect(dropzone).not.toHaveClass('border-primary')
  })

  it('does not process a dropped file when disabled', () => {
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} disabled />)
    const dropzone = screen.getByRole('button', { name: /upload file/i })
    const file = makeFile('report.pdf', 1024, 'application/pdf')

    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } })

    expect(onFilesSelected).not.toHaveBeenCalled()
  })

  it('ignores an empty FileList from drop', () => {
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} />)
    const dropzone = screen.getByRole('button', { name: /upload file/i })

    fireEvent.drop(dropzone, { dataTransfer: { files: [] } })

    expect(onFilesSelected).not.toHaveBeenCalled()
  })

  it('matches an accept wildcard MIME pattern and rejects a non-matching one', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} accept="image/*" />)
    const input = screen.getByLabelText(/upload file/i, { selector: 'input' })

    await user.upload(input, makeFile('photo.png', 1024, 'image/png'))
    expect(onFilesSelected).toHaveBeenCalledWith([expect.objectContaining({ name: 'photo.png' })])

    onFilesSelected.mockClear()
    await user.upload(input, makeFile('report.pdf', 1024, 'application/pdf'))
    expect(onFilesSelected).not.toHaveBeenCalled()
  })

  it('matches an exact accept MIME type', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} accept="application/pdf" />)
    const input = screen.getByLabelText(/upload file/i, { selector: 'input' })

    await user.upload(input, makeFile('report.pdf', 1024, 'application/pdf'))

    expect(onFilesSelected).toHaveBeenCalledWith([expect.objectContaining({ name: 'report.pdf' })])
  })

  it('treats an empty accept segment as matching anything', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const onFilesSelected = vi.fn()
    render(<FileUpload onFilesSelected={onFilesSelected} accept=".pdf,," />)
    const input = screen.getByLabelText(/upload file/i, { selector: 'input' })

    await user.upload(input, makeFile('photo.png', 1024, 'image/png'))

    expect(onFilesSelected).toHaveBeenCalledWith([expect.objectContaining({ name: 'photo.png' })])
  })
})
