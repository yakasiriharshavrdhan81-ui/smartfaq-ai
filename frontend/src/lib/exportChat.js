import { jsPDF } from 'jspdf'

function formatTime(iso) {
  try {
    const d = iso ? new Date(iso.includes('T') || iso.endsWith('Z') ? iso : iso.replace(' ', 'T') + 'Z') : new Date()
    return d.toLocaleString()
  } catch {
    return new Date().toLocaleString()
  }
}

export function exportChatAsTXT(messages, title = 'SmartFAQ AI Conversation') {
  const lines = [
    '===========================================',
    `  ${title}`,
    `  Exported: ${new Date().toLocaleString()}`,
    '===========================================',
    '',
  ]
  for (const m of messages) {
    const speaker = m.role === 'user' ? 'USER' : 'SMARTFAQ AI'
    lines.push(`[${formatTime(m.created_at)}] ${speaker}:`)
    lines.push(m.content)
    if (m.role === 'assistant' && typeof m.confidence === 'number') {
      lines.push(`(Confidence: ${Math.round(m.confidence * 100)}%${m.matched_category ? ` | Category: ${m.matched_category}` : ''})`)
    }
    lines.push('')
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `smartfaq-chat-${Date.now()}.txt`
  a.click()
  URL.revokeObjectURL(url)
}

export function exportChatAsPDF(messages, title = 'SmartFAQ AI Conversation') {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 44
  const maxWidth = pageWidth - margin * 2

  // Header band
  doc.setFillColor(67, 56, 202)
  doc.rect(0, 0, pageWidth, 72, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('SmartFAQ AI — Chat Transcript', margin, 34)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`${title}  |  Exported ${new Date().toLocaleString()}`, margin, 54)

  let y = 98

  for (const m of messages) {
    const isUser = m.role === 'user'
    const label = `${isUser ? 'You' : 'SmartFAQ AI'}  •  ${formatTime(m.created_at)}`
    const bodyLines = doc.splitTextToSize(m.content || '', maxWidth - 20)
    const boxHeight = 28 + bodyLines.length * 14 + (m.confidence != null && !isUser ? 16 : 0)

    if (y + boxHeight > pageHeight - margin) {
      doc.addPage()
      y = margin
    }

    if (isUser) {
      doc.setFillColor(238, 242, 255)
      doc.setDrawColor(199, 210, 254)
    } else {
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(226, 232, 240)
    }
    doc.roundedRect(margin, y, maxWidth, boxHeight, 8, 8, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(isUser ? 67 : 15, isUser ? 56 : 23, isUser ? 202 : 42)
    doc.text(label, margin + 12, y + 16)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10.5)
    doc.setTextColor(23, 37, 84)
    doc.text(bodyLines, margin + 12, y + 32)

    if (!isUser && typeof m.confidence === 'number') {
      doc.setFontSize(8.5)
      doc.setTextColor(100, 116, 139)
      const meta = `Confidence: ${Math.round(m.confidence * 100)}%${m.matched_category ? `  |  Category: ${m.matched_category}` : ''}`
      doc.text(meta, margin + 12, y + boxHeight - 10)
    }

    y += boxHeight + 12
  }

  doc.save(`smartfaq-chat-${Date.now()}.pdf`)
}
