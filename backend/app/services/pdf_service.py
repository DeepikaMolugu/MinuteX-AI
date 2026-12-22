from __future__ import annotations

import csv
import io
import json
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def generate_meeting_pdf(meeting_data: dict) -> bytes:
    """Generate a clean, styled SaaS-grade PDF meeting report using ReportLab."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        rightMargin=1.7 * cm,
        leftMargin=1.7 * cm,
        topMargin=1.8 * cm,
        bottomMargin=1.8 * cm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "MMTitle",
        parent=styles["Heading1"],
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "MMSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#475569"),
        spaceAfter=14,
    )
    h2_style = ParagraphStyle(
        "MMH2",
        parent=styles["Heading2"],
        fontSize=13,
        leading=16,
        textColor=colors.HexColor("#3730a3"),
        spaceBefore=14,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "MMBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=6,
    )
    small_style = ParagraphStyle(
        "MMSmall",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#475569"),
    )

    story = []
    story.append(Paragraph("MinuteXAI — Structured Meeting Report", subtitle_style))
    story.append(Paragraph(escape(meeting_data.get("title", "Untitled Meeting")), title_style))
    participants = meeting_data.get("participants") or []
    meta = (
        f"<b>Date:</b> {escape(str(meeting_data.get('meeting_date', 'N/A')))} &nbsp;|&nbsp; "
        f"<b>Engine:</b> {escape(str(meeting_data.get('analysis_mode_label', 'NLP')))} &nbsp;|&nbsp; "
        f"<b>Participants:</b> {escape(', '.join(participants) if participants else 'Not identified')}"
    )
    story.append(Paragraph(meta, subtitle_style))

    # Analysis notes / warnings (e.g. LLM fallback reason or single-speaker local audio)
    notes_list = list(meeting_data.get("warnings") or [])
    if participants == ["Speaker 1"] and (meeting_data.get("transcript") or {}).get("transcription_engine"):
        notes_list.append(
            "Local Whisper transcription does not perform speaker diarization; all segments are labeled Speaker 1."
        )
    if notes_list:
        note_style = ParagraphStyle(
            "MMNote",
            parent=small_style,
            fontSize=8.0,
            leading=11.0,
            textColor=colors.HexColor("#92400e"),
            backColor=colors.HexColor("#fffbeb"),
            borderColor=colors.HexColor("#fcd34d"),
            borderWidth=0.6,
            borderPadding=6,
            spaceAfter=8,
        )
        story.append(Paragraph("<b>Analysis Notes:</b> " + escape(" | ".join(notes_list)), note_style))

    # Summary
    story.append(Paragraph("1. Executive Summary", h2_style))
    story.append(Paragraph(escape(meeting_data.get("short_summary") or "No summary generated."), body_style))
    if meeting_data.get("detailed_summary"):
        story.append(Paragraph(escape(meeting_data["detailed_summary"]), small_style))

    topics = meeting_data.get("topics") or []
    if topics:
        story.append(Paragraph("2. Key Discussion Topics", h2_style))
        story.append(Paragraph(escape(" • ".join(topics)), body_style))

    # Confirmed Decisions
    decisions = meeting_data.get("decisions") or []
    confirmed = [d for d in decisions if d.get("classification") == "explicit" and d.get("status") != "Rejected"]
    interps = [d for d in decisions if d.get("classification") == "interpretation" and d.get("status") != "Rejected"]

    story.append(Paragraph("3. Explicit / Confirmed Decisions", h2_style))
    if confirmed:
        rows = [["Decision", "Status", "Speaker / Ref"]]
        for d in confirmed:
            ref = f"{d.get('speaker') or 'Unknown'} {('[' + d['timestamp'] + ']') if d.get('timestamp') else ''}: {d.get('transcript_reference') or d.get('reference_status', '')}"
            rows.append([
                Paragraph(escape(d.get("description", "")), small_style),
                Paragraph(escape(d.get("status", "Needs Review")), small_style),
                Paragraph(escape(ref[:180]), small_style),
            ])
        t = Table(rows, colWidths=[7.2 * cm, 2.8 * cm, 7.6 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#eef2ff")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#1e1b4b")),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 9),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(t)
    else:
        story.append(Paragraph("No explicit decisions identified.", small_style))

    # Action Items
    story.append(Paragraph("4. Action Items", h2_style))
    actions = [a for a in (meeting_data.get("action_items") or []) if a.get("status") != "Rejected"]
    if actions:
        rows = [["Task", "Owner", "Deadline", "Priority", "Status"]]
        for a in actions:
            rows.append([
                Paragraph(escape(a.get("description", "")), small_style),
                Paragraph(escape(a.get("owner", "Owner not specified")), small_style),
                Paragraph(escape(a.get("deadline", "Deadline not specified")), small_style),
                Paragraph(escape(a.get("priority", "Medium")), small_style),
                Paragraph(escape(a.get("status", "Needs Review")), small_style),
            ])
        t = Table(rows, colWidths=[6.8 * cm, 3.2 * cm, 3.0 * cm, 2.0 * cm, 2.6 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#eef2ff")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#1e1b4b")),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 9),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(t)
    else:
        story.append(Paragraph("No action items extracted.", small_style))

    # Unresolved Points
    unresolved = [u for u in (meeting_data.get("unresolved_points") or []) if u.get("status") != "Rejected"]
    story.append(Paragraph("5. Unresolved Discussion Points", h2_style))
    if unresolved:
        for u in unresolved:
            line = f"<b>[{escape(u.get('point_type', 'Open Question'))}]</b> {escape(u.get('description', ''))}"
            story.append(Paragraph(line, small_style))
            story.append(Spacer(1, 3))
    else:
        story.append(Paragraph("No unresolved points flagged.", small_style))

    # AI Interpretations requiring confirmation
    story.append(Paragraph("6. AI Interpretations Requiring Confirmation", h2_style))
    if interps:
        for d in interps:
            line = (
                f"<b>Suggested interpretation – needs confirmation:</b> {escape(d.get('description', ''))} "
                f"<i>(Status: {escape(d.get('status', 'Needs Review'))})</i>"
            )
            story.append(Paragraph(line, small_style))
            story.append(Spacer(1, 3))
    else:
        story.append(Paragraph("None flagged.", small_style))

    story.append(Spacer(1, 14))
    story.append(Paragraph(
        "Generated by MinuteXAI. Always verify AI-extracted decisions and suggestions against the original transcript before publishing.",
        ParagraphStyle("MMFoot", parent=small_style, fontSize=7.5, textColor=colors.HexColor("#64748b")),
    ))

    doc.build(story)
    return buf.getvalue()


def generate_actions_csv(actions: list[dict]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "ID", "Meeting Title", "Meeting Date", "Task Description",
        "Responsible Owner", "Deadline", "Priority", "Status",
        "Speaker", "Timestamp", "Transcript Reference", "Reference Status",
    ])
    for a in actions:
        writer.writerow([
            a.get("id", ""),
            a.get("meeting_title", ""),
            a.get("meeting_date", ""),
            a.get("description", ""),
            a.get("owner", "Owner not specified"),
            a.get("deadline", "Deadline not specified"),
            a.get("priority", "Medium"),
            a.get("status", "Needs Review"),
            a.get("speaker") or "",
            a.get("timestamp") or "",
            a.get("transcript_reference") or "",
            a.get("reference_status") or "",
        ])
    return buf.getvalue()
