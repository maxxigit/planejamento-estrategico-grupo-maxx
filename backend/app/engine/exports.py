from __future__ import annotations
import io
from typing import Any, Dict
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

from .calculations import MONTH_NAMES, compute_full_plan, default_stage_data
from .consistency import compute_stage_10_analytics
from .materializer import DRE_LINE_META, CF_LINE_META

# Paleta Grupo Maxx
HEX_ORANGE = "F37021"
HEX_BLACK = "111111"
HEX_GRAPHITE = "333333"
HEX_GRAY_LIGHT = "F3F3F3"
HEX_WHITE = "FFFFFF"


def _fmt_brl(val: float | None) -> str:
    if val is None:
        return "—"
    s = f"{val:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {s}"


def generate_excel_workbook(company_name: str, plan_year: int, stage_data: Dict[str, Any], blank: bool = False) -> bytes:
    if blank:
        stage_data = default_stage_data(company_name, plan_year=plan_year)
    computed = compute_full_plan(stage_data)
    s10 = compute_stage_10_analytics(stage_data, computed)

    wb = Workbook()

    fill_black = PatternFill("solid", fgColor=HEX_BLACK)
    fill_orange = PatternFill("solid", fgColor=HEX_ORANGE)
    fill_light = PatternFill("solid", fgColor=HEX_GRAY_LIGHT)
    font_title = Font(name="Calibri", size=14, bold=True, color=HEX_WHITE)
    font_header = Font(name="Calibri", size=10, bold=True, color=HEX_WHITE)
    font_bold = Font(name="Calibri", size=10, bold=True, color=HEX_BLACK)
    font_normal = Font(name="Calibri", size=10, color=HEX_GRAPHITE)
    thin = Side(style="thin", color="CCCCCC")
    border_all = Border(left=thin, right=thin, top=thin, bottom=thin)

    def _style_banner(ws, text: str, cols: int):
        ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=cols)
        cell = ws.cell(row=1, column=1, value=text)
        cell.fill = fill_black
        cell.font = font_title
        cell.alignment = Alignment(horizontal="left", vertical="center", indent=1)
        ws.row_dimensions[1].height = 30

    # --- Aba 1: Resumo Executivo ---
    ws1 = wb.active
    ws1.title = "Resumo Executivo"
    _style_banner(ws1, f"PLANEJAMENTO ESTRATÉGICO GRUPO MAXX · {company_name.upper()} · {plan_year}", 4)

    s0 = stage_data.get("stage_00", {})
    s2 = stage_data.get("stage_02", {})
    s3 = stage_data.get("stage_03", {})
    s7 = stage_data.get("stage_07", {})
    c4 = computed["stage_04"]
    c7 = computed["stage_07"]

    summary_rows = [
        ("INDICADOR / BLOCO", "VALOR / DEFINIÇÃO", "ORIGEM", "OBSERVAÇÃO"),
        ("Empresa", company_name, "Etapa 00", s0.get("business_model", "")),
        ("Regime Tributário", computed["stage_06"]["regime"], "Etapa 00/06", f"Alíquota aplicada: {c7['tax_rate_plan_pct']}%"),
        ("Receita Base (Ano Anterior)", _fmt_brl(c4["revenue_base"]), "Etapa 00", s0.get("data_source", "")),
        ("Ambição do Ano", _fmt_brl(c4["ambition_plan_year"]), "Etapa 03", s3.get("vision_long_term", "")),
        ("Meta Escolhida", _fmt_brl(c4["chosen_metrics"]["revenue_target"]), "Etapa 04", f"Cenário: {c4['chosen_scenario'].upper()}"),
        ("Receita Orçada", _fmt_brl(c7["summary"]["revenue_total"]), "Etapa 07", f"{c7['summary']['budget_vs_target_pct']:+.1f}% vs meta"),
        ("EBITDA Orçado", _fmt_brl(c7["summary"]["ebitda_total"]), "Etapa 07", f"Margem: {c7['summary']['ebitda_margin_pct']:.1f}%"),
        ("Lucro Líquido Orçado", _fmt_brl(c7["summary"]["net_income_total"]), "Etapa 07", "Após depreciação, juros e IR/CSLL"),
        ("Menor Saldo de Caixa", _fmt_brl(c7["summary"]["min_cash_balance"]), "Etapa 07", f"Mês crítico: {c7['summary']['min_cash_month_name']}"),
        ("Plano B (Gatilho de Caixa)", _fmt_brl(s7.get("contingency_cash_threshold", 0)), "Etapa 07", s7.get("contingency_plan", "")),
        ("Missão", s3.get("mission", ""), "Etapa 03", ""),
        ("Visão Longo Prazo", s3.get("vision_long_term", ""), "Etapa 03", ""),
        ("Valores", s3.get("values", ""), "Etapa 03", ""),
        ("Onde Jogar", s3.get("where_to_play", ""), "Etapa 03", ""),
        ("Como Vencer", s3.get("how_to_win", ""), "Etapa 03", ""),
        ("Renúncias (Não Faremos)", s3.get("renunciations", ""), "Etapa 03", ""),
        ("SWOT · Atacar", s2.get("tows", {}).get("attack", ""), "Etapa 02", ""),
        ("SWOT · Corrigir", s2.get("tows", {}).get("fix", ""), "Etapa 02", ""),
        ("SWOT · Proteger", s2.get("tows", {}).get("protect", ""), "Etapa 02", ""),
        ("Pendências Abertas", str(s10["pendencias_count"]), "Etapa 10", "; ".join(s10["pendencias"][:5])),
    ]

    for r_idx, row in enumerate(summary_rows, start=3):
        for c_idx, val in enumerate(row, start=1):
            cell = ws1.cell(row=r_idx, column=c_idx, value=val)
            cell.border = border_all
            if r_idx == 3:
                cell.fill = fill_orange
                cell.font = font_header
            else:
                cell.font = font_bold if c_idx == 1 else font_normal
                if r_idx % 2 == 0:
                    cell.fill = fill_light

    ws1.column_dimensions["A"].width = 30
    ws1.column_dimensions["B"].width = 40
    ws1.column_dimensions["C"].width = 16
    ws1.column_dimensions["D"].width = 48

    # --- Aba 2: DRE Mensal ---
    ws2 = wb.create_sheet("DRE Mensal")
    _style_banner(ws2, f"DRE ORÇADA MENSAL {plan_year} · {company_name.upper()}", 14)
    headers = ["LINHA DA DRE"] + MONTH_NAMES + ["TOTAL ANO"]
    for c_idx, h in enumerate(headers, start=1):
        cell = ws2.cell(row=3, column=c_idx, value=h)
        cell.fill = fill_orange
        cell.font = font_header
        cell.alignment = Alignment(horizontal="center")

    for r_offset, (code, label, _) in enumerate(DRE_LINE_META):
        r_num = 4 + r_offset
        is_total = code in ("margem_contribuicao", "ebitda", "lair", "lucro_liquido")
        lbl_cell = ws2.cell(row=r_num, column=1, value=label)
        lbl_cell.font = font_bold if is_total else font_normal
        lbl_cell.border = border_all
        if is_total:
            lbl_cell.fill = fill_light
        vals = c7["dre"]["months"][code]
        for m_idx in range(12):
            c = ws2.cell(row=r_num, column=2 + m_idx, value=vals[m_idx])
            c.number_format = '#,##0.00'
            c.font = font_bold if is_total else font_normal
            c.border = border_all
            if is_total:
                c.fill = fill_light
        tot_cell = ws2.cell(row=r_num, column=14, value=f"=SUM(B{r_num}:M{r_num})")
        tot_cell.number_format = '#,##0.00'
        tot_cell.font = font_bold
        tot_cell.border = border_all
        tot_cell.fill = fill_light

    ws2.column_dimensions["A"].width = 34
    for col_i in range(2, 15):
        ws2.column_dimensions[get_column_letter(col_i)].width = 14

    # --- Aba 3: Fluxo de Caixa ---
    ws3 = wb.create_sheet("Fluxo de Caixa")
    _style_banner(ws3, f"FLUXO DE CAIXA PROJETADO {plan_year} · {company_name.upper()}", 14)
    headers_cf = ["LINHA DO CAIXA"] + MONTH_NAMES + ["TOTAL / FINAL"]
    for c_idx, h in enumerate(headers_cf, start=1):
        cell = ws3.cell(row=3, column=c_idx, value=h)
        cell.fill = fill_orange
        cell.font = font_header
        cell.alignment = Alignment(horizontal="center")

    for r_offset, (code, label, _) in enumerate(CF_LINE_META):
        r_num = 4 + r_offset
        is_hi = code in ("saldo_inicial", "saldo_final", "caixa_minimo_seguranca")
        ws3.cell(row=r_num, column=1, value=label).font = font_bold if is_hi else font_normal
        ws3.cell(row=r_num, column=1).border = border_all
        vals = c7["cashflow"]["months"][code]
        for m_idx in range(12):
            c = ws3.cell(row=r_num, column=2 + m_idx, value=vals[m_idx])
            c.number_format = '#,##0.00'
            c.font = font_bold if is_hi else font_normal
            c.border = border_all
            if is_hi:
                c.fill = fill_light
        tot_c = ws3.cell(row=r_num, column=14, value=c7["cashflow"]["totals"][code])
        tot_c.number_format = '#,##0.00'
        tot_c.font = font_bold
        tot_c.border = border_all
        tot_c.fill = fill_light

    ws3.column_dimensions["A"].width = 36
    for col_i in range(2, 15):
        ws3.column_dimensions[get_column_letter(col_i)].width = 14

    # --- Aba 4: OKRs e 5W2H ---
    ws4 = wb.create_sheet("OKRs e 5W2H")
    _style_banner(ws4, f"OKRs E PLANO DE AÇÃO 5W2H (Q1) · {company_name.upper()}", 8)
    okr_headers = ["OBJETIVO", "KR / AÇÃO", "DONO", "QUANDO", "ONDE", "COMO", "CUSTO (R$)", "ICE SCORE"]
    for c_idx, h in enumerate(okr_headers, start=1):
        cell = ws4.cell(row=3, column=c_idx, value=h)
        cell.fill = fill_orange
        cell.font = font_header

    row_cursor = 4
    for obj_i, obj in enumerate(stage_data.get("stage_08", {}).get("objectives", []), start=1):
        g_lbl = obj.get("goal_label", "")
        title = obj.get("title", "") or f"Objetivo {obj_i}"
        prefix = f"META {obj_i} [{g_lbl}]: {title}" if g_lbl else f"OBJ {obj_i}: {title}"
        for kr in obj.get("krs", []):
            okr_t = (kr.get("okr") or "").strip()
            met_t = (kr.get("metric") or "").strip()
            if okr_t or met_t:
                desc = f"OKR: {okr_t} — {met_t}" if (okr_t and met_t) else f"KR: {okr_t or met_t}"
                ws4.append([prefix, desc, kr.get("owner", ""), "Anual", "", "", 0, ""])
                row_cursor += 1
        acts = stage_data.get("stage_09", {}).get("actions_by_objective", [])
        if obj_i - 1 < len(acts):
            for act in acts[obj_i - 1]:
                if (act.get("what") or "").strip():
                    ice = int(act.get("ice_i", 7)) * int(act.get("ice_c", 7)) * int(act.get("ice_e", 7))
                    ws4.append([
                        prefix,
                        f"AÇÃO: {act.get('what')}",
                        act.get("who", ""),
                        act.get("when", ""),
                        act.get("where", ""),
                        act.get("how", ""),
                        float(act.get("cost", 0) or 0),
                        ice,
                    ])
                    row_cursor += 1

    for col_i, w in enumerate([30, 38, 20, 12, 18, 32, 14, 12], start=1):
        ws4.column_dimensions[get_column_letter(col_i)].width = w

    # --- Aba 5: Forecast vs Realizado ---
    ws5 = wb.create_sheet("Forecast vs Realizado")
    _style_banner(ws5, f"ACOMPANHAMENTO MENSAL FORECAST VS REALIZADO {plan_year}", 7)
    f_headers = ["MÊS", "LINHA DRE", "ORÇADO", "REALIZADO", "DESVIO (R$)", "DESVIO (%)", "SEMÁFORO"]
    for c_idx, h in enumerate(f_headers, start=1):
        cell = ws5.cell(row=3, column=c_idx, value=h)
        cell.fill = fill_orange
        cell.font = font_header

    for m_rep in computed["stage_11"]["months"]:
        for ln in m_rep["lines"]:
            ws5.append([
                m_rep["month_name"],
                ln["label"],
                ln["budgeted"],
                ln["actual"] if ln["actual"] is not None else "",
                ln["variance"] if ln["variance"] is not None else "",
                (ln["variance_pct"] / 100.0) if ln["variance_pct"] is not None else "",
                ln["status"],
            ])
    for col_i, w in enumerate([10, 32, 16, 16, 16, 12, 18], start=1):
        ws5.column_dimensions[get_column_letter(col_i)].width = w

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def generate_one_page_pdf(company_name: str, plan_year: int, stage_data: Dict[str, Any]) -> bytes:
    computed = compute_full_plan(stage_data)
    s10 = compute_stage_10_analytics(stage_data, computed)

    s1 = stage_data.get("stage_01", {})
    s2 = stage_data.get("stage_02", {})
    s3 = stage_data.get("stage_03", {})
    s4 = stage_data.get("stage_04", {})
    s7 = stage_data.get("stage_07", {})
    s8 = stage_data.get("stage_08", {})
    s9 = stage_data.get("stage_09", {})
    c4 = computed["stage_04"]
    c7 = computed["stage_07"]

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=landscape(A4),
        leftMargin=10 * mm,
        rightMargin=10 * mm,
        topMargin=9 * mm,
        bottomMargin=9 * mm,
    )

    c_orange = colors.HexColor("#F37021")
    c_black = colors.HexColor("#111111")
    c_graphite = colors.HexColor("#333333")
    c_light = colors.HexColor("#F3F3F3")

    styles = getSampleStyleSheet()
    st_title = ParagraphStyle("MaxxTitle", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=13, textColor=colors.white, leading=16)
    st_sub = ParagraphStyle("MaxxSub", parent=styles["Normal"], fontName="Helvetica", fontSize=8.5, textColor=colors.HexColor("#F3F3F3"), leading=11)
    st_h = ParagraphStyle("MaxxH", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=8.5, textColor=c_orange, leading=10, spaceAfter=2)
    st_body = ParagraphStyle("MaxxB", parent=styles["Normal"], fontName="Helvetica", fontSize=7.5, textColor=c_graphite, leading=9.8)

    story = []

    # Header Bar
    header_tbl = Table(
        [[
            Paragraph(f"PLANEJAMENTO ESTRATÉGICO GRUPO MAXX · PLANO DE 1 PÁGINA {plan_year}", st_title),
            Paragraph(f"<b>{company_name.upper()}</b><br/>Cenário: {c4['chosen_scenario'].upper()} | Pendências: {s10['pendencias_count']}", st_sub),
        ]],
        colWidths=[195 * mm, 82 * mm],
    )
    header_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), c_black),
        ("LINEBELOW", (0, 0), (-1, -1), 3, c_orange),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(header_tbl)
    story.append(Spacer(1, 4 * mm))

    def _box(title: str, lines: list[str]) -> list:
        content = [Paragraph(title, st_h)]
        for ln in lines:
            content.append(Paragraph(ln, st_body))
        return content

    # Row 1: Missão, Visão, Valores + Escolhas + Metas/Orçamento
    col1 = _box("1. MISSÃO, VISÃO, VALORES & ESCOLHAS", [
        f"<b>Missão:</b> {s3.get('mission') or '—'}",
        f"<b>Visão Longo Prazo:</b> {s3.get('vision_long_term') or '—'}",
        f"<b>Valores:</b> {s3.get('values') or '—'}",
        f"<b>Onde Jogar:</b> {s3.get('where_to_play') or '—'} | <b>Renúncias:</b> {s3.get('renunciations') or '—'}",
    ])
    col2 = _box("2. DIAGNÓSTICO & DECISÕES SWOT", [
        f"<b>Onde a empresa trava:</b> {s1.get('bottleneck_level', '—')} — {s1.get('daily_signal') or '—'}",
        f"<b>Atacar:</b> {s2.get('tows', {}).get('attack') or '—'}",
        f"<b>Corrigir:</b> {s2.get('tows', {}).get('fix') or '—'}",
        f"<b>Proteger:</b> {s2.get('tows', {}).get('protect') or '—'}",
    ])
    ind_summary_parts = []
    for ind in c4.get("chosen_indicators", []):
        if ind["unit"] == "count":
            val_txt = f"{int(ind['target_value'])} un"
        elif ind["unit"] == "percent":
            val_txt = f"{ind['target_value']:.1f}%"
        else:
            val_txt = _fmt_brl(ind["target_value"])
        ind_summary_parts.append(f"<b>{ind['label']}:</b> {val_txt} ({ind['growth_pct']:+.1f}%)")
    col3 = _box(f"3. METAS, ORÇAMENTO & PLANO B ({plan_year})", [
        " | ".join(ind_summary_parts[:2]),
        " | ".join(ind_summary_parts[2:]),
        f"<b>Orçado:</b> {_fmt_brl(c7['summary']['revenue_total'])} | <b>EBITDA:</b> {_fmt_brl(c7['summary']['ebitda_total'])} ({c7['summary']['ebitda_margin_pct']:.1f}%)",
        f"<b>Menor Caixa ({c7['summary']['min_cash_month_name']}):</b> {_fmt_brl(c7['summary']['min_cash_balance'])} | <b>Plano B (&lt;{_fmt_brl(s7.get('contingency_cash_threshold', 0))}):</b> {s7.get('contingency_plan') or '—'}",
    ])

    row1 = Table([[col1, col2, col3]], colWidths=[92 * mm, 92 * mm, 93 * mm])
    row1.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (-1, -1), c_light),
        ("BOX", (0, 0), (0, 0), 0.5, colors.HexColor("#DDDDDD")),
        ("BOX", (1, 0), (1, 0), 0.5, colors.HexColor("#DDDDDD")),
        ("BOX", (2, 0), (2, 0), 0.5, colors.HexColor("#DDDDDD")),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(row1)
    story.append(Spacer(1, 3.5 * mm))

    # Row 2: OKRs + Top Ações ICE + Premissas & Rituais
    okr_lines = []
    for i, obj in enumerate(s8.get("objectives", []), start=1):
        t = (obj.get("title") or "").strip()
        if t:
            okr_lines.append(f"<b>OBJ {i}:</b> {t}")
        for kr in obj.get("krs", []):
            if (kr.get("metric") or "").strip():
                okr_lines.append(f"• {kr.get('metric')} <i>({kr.get('owner') or 'Sem dono'})</i>")
    if not okr_lines:
        okr_lines = ["Nenhum OKR preenchido ainda."]

    ice_lines = [
        f"#{idx} <b>{a['what']}</b> ({a['who']} · {a['when'] or 'Q1'}) — ICE {a['ice_score']}"
        for idx, a in enumerate(s10["ice_ranking"][:6], start=1)
    ] or ["Nenhuma ação 5W2H preenchida ainda."]

    prem_lines = []
    for i, p in enumerate(s4.get("critical_premises", []), start=1):
        if (p.get("premise") or "").strip():
            prem_lines.append(f"<b>P{i}:</b> {p['premise']} <i>(Aviso: {p.get('early_indicator') or '—'})</i>")
    rit_defined = [r for r in s9.get("rituals", []) if (r.get("when") or "").strip()]
    prem_lines.append(f"<b>Rituais ativos ({len(rit_defined)}/5):</b> " + (", ".join(f"{r['title']} ({r['when']})" for r in rit_defined) or "Pendente"))

    row2 = Table(
        [[_box("4. OKRs DO ANO", okr_lines), _box("5. PRIORIDADES 90 DIAS (ICE)", ice_lines), _box("6. PREMISSAS CRÍTICAS & RITUAIS", prem_lines)]],
        colWidths=[92 * mm, 92 * mm, 93 * mm],
    )
    row2.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (-1, -1), colors.white),
        ("BOX", (0, 0), (0, 0), 0.5, colors.HexColor("#DDDDDD")),
        ("BOX", (1, 0), (1, 0), 0.5, colors.HexColor("#DDDDDD")),
        ("BOX", (2, 0), (2, 0), 0.5, colors.HexColor("#DDDDDD")),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(row2)
    story.append(Spacer(1, 3 * mm))

    # Row 3: Consistência
    checks_str = "   |   ".join(f"<b>{c['title']}:</b> {c['status']}" for c in s10["consistency_checks"])
    foot_tbl = Table([[Paragraph(f"<b>AUDITORIA DE CONSISTÊNCIA:</b> {checks_str}", st_body)]], colWidths=[277 * mm])
    foot_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), c_light),
        ("LINEABOVE", (0, 0), (-1, -1), 1.5, c_orange),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(foot_tbl)

    doc.build(story)
    return buf.getvalue()
