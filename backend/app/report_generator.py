
from pathlib import Path
from datetime import datetime, timezone
from uuid import uuid4
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)

from .schemas import ReportRequest


BASE_DIR = Path(__file__).resolve().parent.parent

REPORT_DIR = BASE_DIR / "reports"

REPORT_DIR.mkdir(
    parents=True,
    exist_ok=True
)


def generate_pdf(data: ReportRequest):

    filename = (
        f"TriageLens_Report_"
        f"{str(data.study_id)[:8]}_"
        f"{uuid4().hex[:8]}.pdf"
    )

    file_path = REPORT_DIR / filename

    document = SimpleDocTemplate(
        str(file_path),
        pagesize=A4,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )

    styles = getSampleStyleSheet()

    styles["Title"].textColor = colors.HexColor(
        "#0D9488"
    )

    elements = []

    def add_text(text):

        safe_text = escape(str(text)).replace(
            "\n",
            "<br/>"
        )

        elements.append(
            Paragraph(
                safe_text,
                styles["BodyText"]
            )
        )

        elements.append(Spacer(1, 8))

    def add_heading(text):

        elements.append(
            Paragraph(
                escape(text),
                styles["Heading2"]
            )
        )

        elements.append(Spacer(1, 8))

    elements.append(
        Paragraph(
            "TriageLens CXR",
            styles["Title"]
        )
    )

    elements.append(
        Paragraph(
            "Research Demonstration Review Report",
            styles["Heading2"]
        )
    )

    add_text(
        "RESEARCH ONLY - NOT FOR CLINICAL DIAGNOSIS"
    )

    elements.append(Spacer(1, 12))

    add_heading("1. Study Information")

    study_rows = [
        ["Study ID", str(data.study_id)],
        [
            "Generated At",
            datetime.now(timezone.utc).strftime(
                "%Y-%m-%d %H:%M UTC"
            )
        ],
        ["Image Name", data.image_name],
        ["Resolution", data.dimensions],
        ["Quality Status", data.quality_status],
        ["Assistance", data.assistance_level],
        ["Workflow", data.workflow_mode]
    ]

    formatted_rows = [
        [
            Paragraph(
                escape(str(cell)),
                styles["BodyText"]
            )
            for cell in row
        ]
        for row in study_rows
    ]

    table = Table(
        formatted_rows,
        colWidths=[120, 350]
    )

    table.setStyle(
        TableStyle([
            (
                "BACKGROUND",
                (0, 0),
                (0, -1),
                colors.HexColor("#E2E8F0")
            ),
            (
                "GRID",
                (0, 0),
                (-1, -1),
                0.5,
                colors.lightgrey
            ),
            (
                "VALIGN",
                (0, 0),
                (-1, -1),
                "TOP"
            ),
            (
                "TOPPADDING",
                (0, 0),
                (-1, -1),
                8
            ),
            (
                "BOTTOMPADDING",
                (0, 0),
                (-1, -1),
                8
            )
        ])
    )

    elements.append(table)

    elements.append(Spacer(1, 20))

    add_heading("2. Doctor Feedback Summary")

    accepted = sum(
        item.decision == "Accepted"
        for item in data.feedback.values()
    )

    edited = sum(
        item.decision == "Edited"
        for item in data.feedback.values()
    )

    rejected = sum(
        item.decision == "Rejected"
        for item in data.feedback.values()
    )

    add_text(f"Accepted: {accepted}")
    add_text(f"Edited: {edited}")
    add_text(f"Rejected: {rejected}")

    add_heading("3. Reviewed Simulated AI Findings")

    for index, (name, feedback) in enumerate(
        data.feedback.items(),
        start=1
    ):

        add_heading(f"{index}. {name}")

        add_text(
            f"Doctor Decision: {feedback.decision}"
        )

        add_text(
            f"Feedback: "
            f"{feedback.note or 'No additional notes'}"
        )

    add_heading("4. Final Review Notes")

    add_text(data.final_notes)

    add_heading("5. Disclaimer")

    add_text(
        "All AI findings are simulated and are not "
        "calculated from the uploaded chest X-ray. "
        "This report is intended solely for research "
        "and demonstration purposes. It must not be "
        "used for clinical diagnosis."
    )

    def footer(canvas, doc):

        canvas.saveState()

        canvas.setFont("Helvetica", 9)

        canvas.setFillColor(colors.grey)

        canvas.drawString(
            40,
            20,
            "TriageLens CXR | Research Prototype"
        )

        canvas.drawRightString(
            A4[0] - 40,
            20,
            f"Page {doc.page}"
        )

        canvas.restoreState()

    try:

        document.build(
            elements,
            onFirstPage=footer,
            onLaterPages=footer
        )

    except Exception:

        file_path.unlink(missing_ok=True)

        raise

    return file_path
