"""
Report route — Dark themed professional PDF matching UI
"""

from flask import Blueprint, send_file, jsonify
import io, os, sys, json, random
from datetime import datetime

report_bp = Blueprint('report', __name__)


def _generate_pdf_report() -> bytes:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.lib import colors
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Table,
        TableStyle, HRFlowable, KeepTogether
    )
    from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT, TA_JUSTIFY
    from reportlab.graphics.shapes import Drawing, Rect, String
    from reportlab.graphics import renderPDF

    # ── Fetch real DB data ────────────────────────────────────────────────────
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    from database import get_analytics
    analytics   = get_analytics()
    total       = analytics.get('total_tickets', 0)
    cat_dist    = analytics.get('category_distribution', [])
    sent_dist   = analytics.get('sentiment_distribution', [])
    model_perf  = analytics.get('model_performance', [])
    recent      = analytics.get('recent_tickets', [])

    # ── UI-matching color palette ─────────────────────────────────────────────
    BG          = colors.HexColor('#060B18')   # page background
    CARD        = colors.HexColor('#0D1526')   # card background
    CARD2       = colors.HexColor('#111827')   # alternate card
    ACCENT      = colors.HexColor('#6366F1')   # indigo-500
    ACCENT2     = colors.HexColor('#8B5CF6')   # purple-500
    BLUE        = colors.HexColor('#3B82F6')
    GREEN       = colors.HexColor('#10B981')
    AMBER       = colors.HexColor('#F59E0B')
    RED         = colors.HexColor('#EF4444')
    TEXT        = colors.HexColor('#F1F5F9')   # slate-100
    TEXT_MUTED  = colors.HexColor('#94A3B8')   # slate-400
    TEXT_DIM    = colors.HexColor('#475569')   # slate-600
    BORDER      = colors.HexColor('#1E293B')   # slate-800
    BORDER2     = colors.HexColor('#334155')   # slate-700
    WHITE       = colors.white

    # ── Styles ────────────────────────────────────────────────────────────────
    def S(name, **kw):
        base = ParagraphStyle(name, fontName='Helvetica',
                              textColor=TEXT, fontSize=9, leading=14)
        for k,v in kw.items():
            setattr(base, k, v)
        return base

    title_s   = S('ti', fontSize=28, fontName='Helvetica-Bold', textColor=WHITE,
                  alignment=TA_CENTER, spaceAfter=3, leading=32)
    grad_s    = S('gr', fontSize=13, fontName='Helvetica-Bold', textColor=ACCENT,
                  alignment=TA_CENTER, spaceAfter=4)
    sub_s     = S('su', fontSize=10, textColor=TEXT_MUTED, alignment=TA_CENTER, spaceAfter=6)
    h1_s      = S('h1', fontSize=14, fontName='Helvetica-Bold', textColor=ACCENT,
                  spaceBefore=16, spaceAfter=7)
    h2_s      = S('h2', fontSize=11, fontName='Helvetica-Bold', textColor=TEXT,
                  spaceBefore=10, spaceAfter=5)
    body_s    = S('bo', fontSize=9, textColor=TEXT_MUTED, spaceAfter=5,
                  leading=15, alignment=TA_JUSTIFY)
    cap_s     = S('ca', fontSize=8, textColor=TEXT_DIM, alignment=TA_CENTER, spaceAfter=3)
    badge_s   = S('ba', fontSize=8, fontName='Helvetica-Bold',
                  textColor=ACCENT, alignment=TA_CENTER)
    label_s   = S('la', fontSize=7.5, textColor=TEXT_DIM,
                  alignment=TA_CENTER, spaceBefore=0, spaceAfter=0)
    val_s     = S('va', fontSize=18, fontName='Helvetica-Bold',
                  textColor=WHITE, alignment=TA_CENTER, spaceAfter=0)

    # ── Table builder ─────────────────────────────────────────────────────────
    def dark_table(data, widths, header_bg=ACCENT, zebra=True):
        t = Table(data, colWidths=widths, repeatRows=1)
        cmds = [
            ('BACKGROUND',    (0,0),  (-1,0),   header_bg),
            ('TEXTCOLOR',     (0,0),  (-1,0),   WHITE),
            ('FONTNAME',      (0,0),  (-1,0),   'Helvetica-Bold'),
            ('FONTSIZE',      (0,0),  (-1,-1),  8),
            ('TOPPADDING',    (0,0),  (-1,-1),  6),
            ('BOTTOMPADDING', (0,0),  (-1,-1),  6),
            ('LEFTPADDING',   (0,0),  (-1,-1),  8),
            ('RIGHTPADDING',  (0,0),  (-1,-1),  8),
            ('GRID',          (0,0),  (-1,-1),  0.4, BORDER2),
            ('ALIGN',         (0,0),  (-1,-1),  'CENTER'),
            ('VALIGN',        (0,0),  (-1,-1),  'MIDDLE'),
            ('TEXTCOLOR',     (0,1),  (-1,-1),  TEXT),
            ('BACKGROUND',    (0,1),  (-1,-1),  CARD),
        ]
        if zebra:
            for i in range(2, len(data), 2):
                cmds.append(('BACKGROUND', (0,i), (-1,i), CARD2))
        t.setStyle(TableStyle(cmds))
        return t

    # ── Bar chart (pure ReportLab shapes) ────────────────────────────────────
    def make_bar_chart(items, value_key='count', label_key='category',
                       width=170*mm, height=50*mm, bar_color=ACCENT):
        if not items:
            return Spacer(1, 4*mm)
        d = Drawing(width, height)
        max_val = max(it[value_key] for it in items) or 1
        n = len(items)
        padding = 8
        bar_area_w = width - 2*padding
        bar_w = min(bar_area_w / n - 6, 28)
        for i, item in enumerate(items):
            x = padding + i * (bar_area_w / n) + (bar_area_w/n - bar_w)/2
            bar_h = (item[value_key] / max_val) * (height - 22)
            bar_col = [ACCENT, BLUE, ACCENT2, GREEN, AMBER, RED][i % 6]
            r = Rect(x, 18, bar_w, bar_h,
                     fillColor=bar_col, strokeColor=None, strokeWidth=0)
            d.add(r)
            # value label on top
            d.add(String(x + bar_w/2, 18 + bar_h + 2,
                         str(item[value_key]),
                         fontSize=7, fillColor=TEXT_MUTED,
                         textAnchor='middle'))
            # x label
            lbl = str(item[label_key])[:10]
            d.add(String(x + bar_w/2, 4,
                         lbl, fontSize=6.5, fillColor=TEXT_DIM,
                         textAnchor='middle'))
        return d

    # ── Confidence bar (inline) ───────────────────────────────────────────────
    def conf_bar(value, width=40*mm):
        if value is None: return Paragraph('—', cap_s)
        pct = round(value * 100, 1)
        d = Drawing(width, 8)
        d.add(Rect(0, 2, width, 4, fillColor=BORDER2, strokeColor=None))
        d.add(Rect(0, 2, width * value, 4, fillColor=ACCENT, strokeColor=None))
        d.add(String(width + 3, 1, f'{pct}%', fontSize=7,
                     fillColor=TEXT, textAnchor='start'))
        return d

    # ── Document ──────────────────────────────────────────────────────────────
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4,
        rightMargin=16*mm, leftMargin=16*mm,
        topMargin=14*mm, bottomMargin=14*mm)

    # Dark background on every page
    page_w, page_h = A4
    def dark_bg(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(BG)
        canvas.rect(0, 0, page_w, page_h, fill=1, stroke=0)
        # subtle grid lines
        canvas.setStrokeColor(colors.HexColor('#0D1526'))
        canvas.setLineWidth(0.3)
        step = 20
        for x in range(0, int(page_w), step):
            canvas.line(x, 0, x, page_h)
        for y in range(0, int(page_h), step):
            canvas.line(0, y, page_w, y)
        # top glow strip
        canvas.setFillColor(colors.HexColor('#6366F1'))
        canvas.setFillAlpha(0.08)
        canvas.rect(0, page_h-80, page_w, 80, fill=1, stroke=0)
        canvas.setFillAlpha(1)
        # page number
        canvas.setFont('Helvetica', 7)
        canvas.setFillColor(TEXT_DIM)
        canvas.drawRightString(page_w - 16*mm, 8*mm,
            f'SmartSupport AI  |  Page {doc.page}')
        canvas.restoreState()

    story = []

    # ── COVER ─────────────────────────────────────────────────────────────────
    story.append(Spacer(1, 18*mm))

    # Logo badge
    logo_d = Drawing(40, 40)
    logo_d.add(Rect(0, 0, 40, 40, rx=8, ry=8,
                    fillColor=ACCENT, strokeColor=None))
    logo_d.add(String(20, 13, '✦', fontSize=20,
                      fillColor=WHITE, textAnchor='middle'))
    story.append(logo_d)
    story.append(Spacer(1, 5*mm))

    story.append(Paragraph("SmartSupport AI", title_s))
    story.append(Paragraph("Multi-LLM Customer Support Automation", grad_s))
    story.append(Paragraph("Research & Performance Report", sub_s))
    story.append(Spacer(1, 3*mm))
    story.append(HRFlowable(width="100%", thickness=1.5,
                             color=ACCENT, spaceAfter=5))
    story.append(Paragraph(
        f"Generated  {datetime.now().strftime('%B %d, %Y  ·  %H:%M UTC')}  "
        f"·  Total Tickets: {total}", cap_s))
    story.append(Spacer(1, 10*mm))

    # ── KPI CARDS ─────────────────────────────────────────────────────────────
    if model_perf:
        avg_conf = round(sum((m['avg_confidence'] or 0) for m in model_perf) / len(model_perf) * 100, 1)
        avg_time = round(sum((m['avg_response_time'] or 0) for m in model_perf) / len(model_perf), 3)
        avg_cost = round(sum((m['avg_cost'] or 0) for m in model_perf) / len(model_perf), 6)
        total_runs = sum((m['total_runs'] or 0) for m in model_perf)
    else:
        avg_conf = avg_time = avg_cost = 0
        total_runs = 0

    kpi = [
        [Paragraph(str(total),       val_s), Paragraph(str(total_runs),   val_s),
         Paragraph(f"{avg_conf}%",   val_s), Paragraph(f"{avg_time}s",    val_s),
         Paragraph(f"${avg_cost}",   val_s)],
        [Paragraph("Total Tickets",  label_s), Paragraph("Model Runs",    label_s),
         Paragraph("Avg Confidence", label_s), Paragraph("Avg Response",  label_s),
         Paragraph("Avg Cost",       label_s)],
    ]
    kpi_t = Table(kpi, colWidths=[36*mm]*5)
    kpi_t.setStyle(TableStyle([
        ('BACKGROUND',    (0,0), (-1,-1), CARD),
        ('BOX',           (0,0), (-1,-1), 0.4, BORDER2),
        ('INNERGRID',     (0,0), (-1,-1), 0.4, BORDER2),
        ('TOPPADDING',    (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('ALIGN',         (0,0), (-1,-1), 'CENTER'),
        ('VALIGN',        (0,0), (-1,-1), 'MIDDLE'),
        ('LINEABOVE',     (0,0), (-1,0),  2, ACCENT),
    ]))
    story.append(kpi_t)
    story.append(Spacer(1, 8*mm))

    # ── LIVE DATA: CATEGORY DISTRIBUTION ─────────────────────────────────────
    if cat_dist:
        story.append(Paragraph("Ticket Category Distribution", h1_s))
        story.append(make_bar_chart(cat_dist, 'count', 'category'))
        story.append(Spacer(1, 4*mm))

        total_cat = sum(c['count'] for c in cat_dist) or 1
        cat_data = [['Category', 'Count', '%', 'Bar']]
        for c in cat_dist:
            pct = round(c['count'] / total_cat * 100, 1)
            bar_w = int(pct / 100 * 25)
            cat_data.append([
                c['category'], str(c['count']), f"{pct}%",
                '█' * bar_w + '░' * (25 - bar_w)
            ])
        t = dark_table(cat_data, [68*mm, 22*mm, 22*mm, 58*mm])
        # Color the bar column
        t.setStyle(TableStyle([('TEXTCOLOR', (3,1), (3,-1), ACCENT),
                                ('FONTNAME',  (3,1), (3,-1), 'Helvetica'),
                                ('FONTSIZE',  (3,1), (3,-1), 7)]))
        story.append(t)
        story.append(Spacer(1, 6*mm))

    # ── SENTIMENT DISTRIBUTION ────────────────────────────────────────────────
    if sent_dist:
        story.append(Paragraph("Sentiment Distribution", h1_s))
        total_sent = sum(s['count'] for s in sent_dist) or 1
        sent_data = [['Sentiment', 'Count', 'Percentage', 'Indicator']]
        sent_col = {'Negative': RED, 'Positive': GREEN, 'Neutral': AMBER}
        for s in sent_dist:
            pct = round(s['count'] / total_sent * 100, 1)
            sent_data.append([s['sentiment'], str(s['count']), f"{pct}%", '●'])
        st = dark_table(sent_data, [58*mm, 30*mm, 40*mm, 42*mm])
        for i, s in enumerate(sent_dist, start=1):
            col = sent_col.get(s['sentiment'], AMBER)
            st.setStyle(TableStyle([('TEXTCOLOR', (3,i), (3,i), col)]))
        story.append(st)
        story.append(Spacer(1, 6*mm))

    # ── MODEL PERFORMANCE ─────────────────────────────────────────────────────
    if model_perf:
        story.append(Paragraph("Live Model Performance Comparison", h1_s))

        MODEL_LABELS = {
            'openai': 'OpenAI GPT-3.5',
            'gemini': 'Google Gemini',
            'llama3': 'Llama 3 (Groq)'
        }
        MODEL_COLORS = {'openai': ACCENT, 'gemini': BLUE, 'llama3': AMBER}

        perf_data = [['Model', 'Avg Response', 'Confidence', 'Avg Cost', 'Runs']]
        for m in model_perf:
            conf_val = round((m['avg_confidence'] or 0) * 100, 1)
            perf_data.append([
                MODEL_LABELS.get(m['model_name'], m['model_name']),
                f"{round(m['avg_response_time'] or 0, 3)}s",
                f"{conf_val}%",
                f"${round(m['avg_cost'] or 0, 6)}",
                str(m['total_runs']),
            ])

        pt = dark_table(perf_data, [55*mm, 32*mm, 32*mm, 32*mm, 19*mm])

        # Highlight best row
        if len(model_perf) > 1:
            best_idx = max(range(len(model_perf)),
                          key=lambda i: (model_perf[i]['avg_confidence'] or 0)) + 1
            pt.setStyle(TableStyle([
                ('BACKGROUND', (0, best_idx), (-1, best_idx),
                 colors.HexColor('#1E1B4B')),
                ('TEXTCOLOR',  (0, best_idx), (0, best_idx), ACCENT),
                ('FONTNAME',   (0, best_idx), (-1, best_idx), 'Helvetica-Bold'),
            ]))
        story.append(pt)
        story.append(Spacer(1, 6*mm))

    # ── RECENT TICKETS ────────────────────────────────────────────────────────
    if recent:
        story.append(Paragraph("Recent Tickets Log", h1_s))

        PRIORITY_COLOR = {'High': RED, 'Medium': AMBER, 'Low': GREEN}
        SENT_COLOR     = {'Negative': RED, 'Positive': GREEN, 'Neutral': AMBER}

        rt_data = [['#', 'Query', 'Category', 'Priority', 'Sentiment', 'Model']]
        for tick in recent[:10]:
            q = (tick.get('query') or '')
            q_short = q[:42] + '…' if len(q) > 42 else q
            rt_data.append([
                str(tick['id']),
                q_short,
                tick.get('category') or '—',
                tick.get('priority') or '—',
                tick.get('sentiment') or '—',
                (tick.get('primary_model') or '—').upper(),
            ])

        rt = dark_table(rt_data, [10*mm, 62*mm, 34*mm, 20*mm, 22*mm, 20*mm])

        # Color priority and sentiment cells
        for i, tick in enumerate(recent[:10], start=1):
            p_col = PRIORITY_COLOR.get(tick.get('priority',''), TEXT_MUTED)
            s_col = SENT_COLOR.get(tick.get('sentiment',''), TEXT_MUTED)
            rt.setStyle(TableStyle([
                ('TEXTCOLOR', (3,i), (3,i), p_col),
                ('TEXTCOLOR', (4,i), (4,i), s_col),
                ('FONTNAME',  (3,i), (4,i), 'Helvetica-Bold'),
            ]))

        story.append(rt)
        story.append(Spacer(1, 8*mm))

    # ── DIVIDER ───────────────────────────────────────────────────────────────
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER2, spaceAfter=6))
    story.append(Paragraph("LLM Research: Model Evaluation", h1_s))
    story.append(Paragraph(
        "Independent comparative analysis of OpenAI GPT-3.5, Google Gemini 1.5 Flash, "
        "and Meta Llama 3 via Groq — evaluated across eight dimensions critical to "
        "enterprise customer support automation.",
        body_s))

    # ── EVAL MATRIX ───────────────────────────────────────────────────────────
    eval_data = [
        ['Criterion',        'OpenAI GPT-3.5', 'Gemini Flash',  'Llama 3 (Groq)'],
        ['Response Quality', '★★★★★',          '★★★★',          '★★★★'],
        ['Speed',            '★★★',             '★★★★',          '★★★★★'],
        ['Cost Efficiency',  '★★★',             '★★★★',          '★★★★★'],
        ['Context Window',   '★★★',             '★★★★★',         '★★★'],
        ['JSON Accuracy',    '★★★★★',           '★★★★',          '★★★'],
        ['Ease of Use',      '★★★★★',           '★★★★',          '★★★★'],
        ['Data Privacy',     '★★★',             '★★★',           '★★★★★'],
        ['Overall Score',    '4.1 / 5.0',       '4.3 / 5.0',     '4.1 / 5.0'],
    ]
    et = dark_table(eval_data, [50*mm, 42*mm, 42*mm, 42*mm], header_bg=colors.HexColor('#1E1B4B'))
    et.setStyle(TableStyle([
        ('TEXTCOLOR',  (0,-1), (-1,-1), WHITE),
        ('FONTNAME',   (0,-1), (-1,-1), 'Helvetica-Bold'),
        ('BACKGROUND', (0,-1), (-1,-1), ACCENT),
        ('TEXTCOLOR',  (1,1),  (-1,-2), AMBER),
    ]))
    story.append(et)
    story.append(Spacer(1, 6*mm))

    # ── PRICING TABLE ─────────────────────────────────────────────────────────
    story.append(Paragraph("Pricing Comparison", h1_s))
    pricing_data = [
        ['Model',            'Input / 1K tokens', 'Output / 1K tokens', 'Free Tier'],
        ['OpenAI GPT-3.5',   '$0.0015',           '$0.0020',            'Trial credit only'],
        ['Gemini Flash',     '$0.00035',           '$0.00105',           '15 req/min free'],
        ['Llama 3 (Groq)',   '$0.0001',            '$0.0001',            '30 req/min free ✓'],
    ]
    story.append(dark_table(pricing_data, [48*mm, 38*mm, 40*mm, 48*mm], header_bg=CARD2))
    story.append(Paragraph(
        "Llama 3 via Groq is ~15x cheaper than GPT-3.5 for high-volume workloads.",
        cap_s))
    story.append(Spacer(1, 6*mm))

    # ── RECOMMENDATION ────────────────────────────────────────────────────────
    story.append(Paragraph("Deployment Recommendation", h1_s))
    rec_data = [
        ['Use Case',                         'Recommended',       'Reason'],
        ['High-volume auto-classification',  'Llama 3 (Groq)',    'Fastest + cheapest'],
        ['Complex / escalation tickets',     'OpenAI GPT-3.5',    'Best quality output'],
        ['Cost-optimized at scale',          'Google Gemini',     'Best cost-quality ratio'],
        ['Compliance / on-premise',          'Llama 3 self-host', 'Open-source weights'],
    ]
    story.append(dark_table(rec_data, [62*mm, 52*mm, 56*mm], header_bg=GREEN))

    # ── FOOTER ────────────────────────────────────────────────────────────────
    story.append(Spacer(1, 10*mm))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER2, spaceAfter=4))
    story.append(Paragraph(
        f"SmartSupport AI  ·  AI Innovation Research Report  ·  "
        f"{datetime.now().strftime('%Y')}  ·  Confidential",
        cap_s))

    doc.build(story, onFirstPage=dark_bg, onLaterPages=dark_bg)
    return buffer.getvalue()


@report_bp.route('/report/download', methods=['GET'])
def download_report():
    try:
        pdf = _generate_pdf_report()
        buf = io.BytesIO(pdf)
        buf.seek(0)
        fname = f"SmartSupport_Report_{datetime.now().strftime('%Y%m%d_%H%M')}.pdf"
        return send_file(buf, as_attachment=True,
                         download_name=fname, mimetype='application/pdf')
    except Exception as e:
        import traceback
        return jsonify({'error': str(e), 'trace': traceback.format_exc()}), 500