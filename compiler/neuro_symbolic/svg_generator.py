"""
VidyaCompile v2 — Deterministic Parametric Accessible SVG Generator (Person A)
Renders accurate, screen-reader-friendly diagrams, graphs, charts, timelines,
and concept flows from structured parameters instead of letting an LLM freehand raw SVG.

Supported template_type values (matching compiler/schemas.py):
  - Physics: "horizontal_block", "inclined_plane", "pulley", "force_vectors"
  - Universal (Math, Social, Economics, Bio, Chem, CS):
    "venn_diagram", "coordinate_graph", "bar_chart", "line_chart", "timeline", "concept_flow"
"""

from __future__ import annotations

import html
import math
from dataclasses import dataclass
from typing import Any, Dict, List


@dataclass
class GeneratedDiagram:
    template_type: str
    svg_markup: str
    aria_description: str
    element_ids: List[str]
    computed_summary: Dict[str, Any]


def _esc(text: Any) -> str:
    return html.escape(str(text), quote=True)


def _fmt(val: float) -> str:
    """Format 6.0 -> '6' and 6.25 -> '6.25' cleanly."""
    rounded = round(float(val), 2)
    return str(int(rounded)) if rounded.is_integer() else str(rounded)


def generate_horizontal_block_svg(
    mass_kg: float = 2.0,
    force_right_n: float = 10.0,
    force_left_n: float = 4.0,
    friction_n: float = 0.0,
    title_hi: str = "Block पर लगने वाले Horizontal Forces का Free Body Diagram",
) -> GeneratedDiagram:
    """Draw a block on a flat surface with opposing horizontal forces and Net Force."""
    if mass_kg <= 0 or friction_n < 0 or force_right_n < 0 or force_left_n < 0:
        raise ValueError("mass must be positive and forces/friction non-negative")
    driving = force_right_n - force_left_n
    used_friction = min(friction_n, abs(driving))  # block assumed to start at rest
    friction_left = used_friction if driving > 0 else 0.0
    friction_right = used_friction if driving < 0 else 0.0
    total_left = force_left_n + friction_left
    total_right = force_right_n + friction_right
    friction_n = used_friction
    net_force = round(total_right - total_left, 2)
    accel = round(net_force / mass_kg, 2) if mass_kg > 0 else 0.0

    if net_force > 0:
        net_dir = "Right"
        net_arrow = (
            '<line x1="165" y1="55" x2="275" y2="55" stroke="#7c3aed" stroke-width="4" stroke-dasharray="6,3" />'
            '<polygon points="275,48 290,55 275,62" fill="#7c3aed" />'
        )
        net_label = f"Net Force = {_fmt(net_force)} N (Right) | a = {_fmt(accel)} m/s²"
    elif net_force < 0:
        net_dir = "Left"
        net_arrow = (
            '<line x1="255" y1="55" x2="145" y2="55" stroke="#7c3aed" stroke-width="4" stroke-dasharray="6,3" />'
            '<polygon points="145,48 130,55 145,62" fill="#7c3aed" />'
        )
        net_label = f"Net Force = {_fmt(abs(net_force))} N (Left) | a = {_fmt(abs(accel))} m/s²"
    else:
        net_dir = "Equilibrium"
        net_arrow = '<rect x="135" y="42" width="150" height="24" rx="6" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.5" />'
        net_label = "Net Force = 0 N (Equilibrium)"

    left_label = f"F2 = {_fmt(total_left)} N (Left)"
    if friction_left > 0 and force_left_n == 0:
        left_label = f"Friction = {_fmt(friction_left)} N (Left)"
    elif friction_left > 0:
        left_label = f"F2+f = {_fmt(total_left)} N (Left)"

    right_label = f"F1 = {_fmt(total_right)} N (Right)"
    if friction_right > 0 and force_right_n == 0:
        right_label = f"Friction = {_fmt(friction_right)} N (Right)"
    elif friction_right > 0:
        right_label = f"F1+f = {_fmt(total_right)} N (Right)"

    aria_desc = (
        f"एक {_fmt(mass_kg)} kg का block समतल सतह पर रखा है। "
        f"दाईं ओर कुल {_fmt(total_right)} N का Force (applied {_fmt(force_right_n)} N"
        + (f", Friction {_fmt(friction_right)} N" if friction_right > 0 else "")
        + f") और बाईं ओर कुल {_fmt(total_left)} N का Force (applied {_fmt(force_left_n)} N"
        + (f", Friction {_fmt(friction_left)} N" if friction_left > 0 else "")
        + f") लग रहा है। "
        f"कुल Net Force {_fmt(abs(net_force))} N ({net_dir}) है और Acceleration {_fmt(abs(accel))} m/s² है।"
    )

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 220" role="img" aria-labelledby="fbd-title fbd-desc">
  <title id="fbd-title">{_esc(title_hi)}</title>
  <desc id="fbd-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="420" height="220" fill="#f8fafc" rx="12" />
  <line x1="25" y1="165" x2="395" y2="165" stroke="#475569" stroke-width="3" />
  <g id="block">
    <rect x="165" y="100" width="90" height="65" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.5" rx="6" />
    <text x="210" y="138" text-anchor="middle" font-size="16" font-weight="bold" fill="#1e3a8a">{_esc(_fmt(mass_kg))} kg</text>
  </g>
  <g id="force-right">
    <line x1="255" y1="132" x2="355" y2="132" stroke="#16a34a" stroke-width="4" />
    <polygon points="355,125 370,132 355,139" fill="#16a34a" />
    <text x="315" y="118" text-anchor="middle" font-size="12" font-weight="bold" fill="#15803d">{_esc(right_label)}</text>
  </g>
  <g id="force-left">
    <line x1="165" y1="132" x2="85" y2="132" stroke="#dc2626" stroke-width="4" />
    <polygon points="85,125 70,132 85,139" fill="#dc2626" />
    <text x="112" y="118" text-anchor="middle" font-size="12" font-weight="bold" fill="#b91c1c">{_esc(left_label)}</text>
  </g>
  <g id="force-net">
    {net_arrow}
    <text x="210" y="34" text-anchor="middle" font-size="13" font-weight="bold" fill="#6d28d9">{_esc(net_label)}</text>
  </g>
</svg>"""

    return GeneratedDiagram(
        template_type="horizontal_block",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=["block", "force-right", "force-left", "force-net"],
        computed_summary={
            "net_force_n": net_force,
            "acceleration_ms2": accel,
            "direction": net_dir,
        },
    )


def generate_inclined_plane_svg(
    mass_kg: float = 5.0,
    angle_deg: float = 30.0,
    friction_n: float = 0.0,
    g: float = 9.8,
    title_hi: str = "Inclined Plane पर Block का Free Body Diagram",
) -> GeneratedDiagram:
    """Draw a block on an inclined ramp with mg*sin(theta), Normal Reaction, and Friction."""
    if mass_kg <= 0 or friction_n < 0 or not 5 <= angle_deg <= 60:
        raise ValueError("incline needs mass > 0, friction >= 0 and an angle of 5 to 60 degrees")
    rad = math.radians(angle_deg)
    mg_sin = round(mass_kg * g * math.sin(rad), 2)
    mg_cos = round(mass_kg * g * math.cos(rad), 2)
    friction_n = round(min(friction_n, mg_sin), 2)  # static friction cannot push uphill past mg sin
    net_down = round(mg_sin - friction_n, 2)

    # Geometry follows the real angle
    base = min(310.0, 140.0 / math.tan(rad))
    ux, uy = math.cos(rad), -math.sin(rad)  # up-slope unit vector
    nx, ny = uy, -ux                        # outward normal
    top_x, top_y = 50 + base, 205 - base * math.tan(rad)
    cx, cy = 50 + base * 0.55 + nx * 22, 205 - base * 0.55 * math.tan(rad) + ny * 22

    def _arrow(dx: float, dy: float, length: float, colour: str) -> str:
        x1, y1 = cx + dx * 24, cy + dy * 24
        x2, y2 = cx + dx * (24 + length), cy + dy * (24 + length)
        head = f"{x2 + dx * 12:.1f},{y2 + dy * 12:.1f} {x2 - dy * 7:.1f},{y2 + dx * 7:.1f} {x2 + dy * 7:.1f},{y2 - dx * 7:.1f}"
        return (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{colour}" stroke-width="4" />'
                f'<polygon points="{head}" fill="{colour}" />')

    aria_desc = (
        f"एक {_fmt(mass_kg)} kg का block {_fmt(angle_deg)} डिग्री के inclined plane पर रखा है। "
        f"ढलान के नीचे की ओर mg sin(theta) = {_fmt(mg_sin)} N लग रहा है, "
        f"Normal Reaction N = {_fmt(mg_cos)} N सतह के लंबवत ऊपर है, "
        f"और Friction = {_fmt(friction_n)} N ऊपर की ओर विरोध कर रहा है।"
    )

    friction_group = ""
    if friction_n > 0:
        friction_group = f"""
  <g id="force-friction">{_arrow(ux, uy, 45, "#dc2626")}
    <text x="300" y="26" text-anchor="middle" font-size="12" font-weight="bold" fill="#b91c1c">Friction = {_esc(_fmt(friction_n))} N (up the slope)</text>
  </g>"""

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 250" role="img" aria-labelledby="inc-title inc-desc">
  <title id="inc-title">{_esc(title_hi)}</title>
  <desc id="inc-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="420" height="250" fill="#f8fafc" rx="12" />
  <g id="incline">
    <polygon points="50,205 {top_x:.1f},205 {top_x:.1f},{top_y:.1f}" fill="#e2e8f0" stroke="#475569" stroke-width="2.5" />
    <text x="{top_x - 45:.1f}" y="220" font-size="13" font-weight="bold" fill="#334155">θ = {_esc(_fmt(angle_deg))}°</text>
  </g>
  <g id="block" transform="translate({cx:.1f},{cy:.1f}) rotate({-angle_deg:.1f})">
    <rect x="-32" y="-22" width="64" height="44" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.5" rx="5" />
    <text x="0" y="5" text-anchor="middle" font-size="14" font-weight="bold" fill="#1e3a8a">{_esc(_fmt(mass_kg))} kg</text>
  </g>
  <g id="force-normal">{_arrow(nx, ny, 50, "#0284c7")}
    <text x="100" y="26" text-anchor="middle" font-size="12" font-weight="bold" fill="#0369a1">Normal N = {_esc(_fmt(mg_cos))} N</text>
  </g>
  <g id="force-gravity">{_arrow(-ux, -uy, 45, "#16a34a")}
    <text x="100" y="46" text-anchor="middle" font-size="12" font-weight="bold" fill="#15803d">mg sinθ = {_esc(_fmt(mg_sin))} N</text>
  </g>{friction_group}
  <g id="force-net">
    <text x="210" y="240" text-anchor="middle" font-size="12" font-weight="bold" fill="#6d28d9">Net Force along slope = {_esc(_fmt(net_down))} N</text>
  </g>
</svg>"""

    ids = ["incline", "block", "force-normal", "force-gravity", "force-net"]
    if friction_n > 0:
        ids.insert(4, "force-friction")

    return GeneratedDiagram(
        template_type="inclined_plane",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=ids,
        computed_summary={
            "mg_sin_n": mg_sin,
            "normal_n": mg_cos,
            "net_force_down_n": net_down,
        },
    )


def generate_pulley_svg(
    mass1_kg: float = 3.0,
    mass2_kg: float = 5.0,
    g: float = 9.8,
    title_hi: str = "Pulley System में Tension और Weight का Free Body Diagram",
) -> GeneratedDiagram:
    """Draw a classic Atwood pulley with two hanging masses, Tension T, and weights."""
    if mass1_kg <= 0 or mass2_kg <= 0:
        raise ValueError("pulley masses must be positive")
    w1 = round(mass1_kg * g, 2)
    w2 = round(mass2_kg * g, 2)
    accel = round(abs(mass2_kg - mass1_kg) * g / (mass1_kg + mass2_kg), 2) if (mass1_kg + mass2_kg) > 0 else 0.0
    tension = round((2 * mass1_kg * mass2_kg * g) / (mass1_kg + mass2_kg), 2) if (mass1_kg + mass2_kg) > 0 else 0.0
    heavier = "m2 (दाईं ओर)" if mass2_kg >= mass1_kg else "m1 (बाईं ओर)"

    aria_desc = (
        f"एक frictionless pulley पर बाईं ओर m1 = {_fmt(mass1_kg)} kg (Weight {_fmt(w1)} N) "
        f"और दाईं ओर m2 = {_fmt(mass2_kg)} kg (Weight {_fmt(w2)} N) लटके हैं। "
        f"रस्सी में ऊपर की ओर Tension T = {_fmt(tension)} N है और "
        + (f"system {_fmt(accel)} m/s² से {heavier} की तरफ चलता है।" if accel else "system संतुलन में है।")
    )

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 250" role="img" aria-labelledby="pul-title pul-desc">
  <title id="pul-title">{_esc(title_hi)}</title>
  <desc id="pul-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="420" height="250" fill="#f8fafc" rx="12" />
  <line x1="150" y1="20" x2="270" y2="20" stroke="#475569" stroke-width="4" />
  <line x1="210" y1="20" x2="210" y2="55" stroke="#475569" stroke-width="3" />
  <g id="pulley-wheel">
    <circle cx="210" cy="65" r="24" fill="#cbd5e1" stroke="#334155" stroke-width="3" />
    <circle cx="210" cy="65" r="5" fill="#334155" />
  </g>
  <line x1="176" y1="65" x2="176" y2="145" stroke="#334155" stroke-width="2.5" />
  <line x1="244" y1="65" x2="244" y2="155" stroke="#334155" stroke-width="2.5" />
  <g id="force-tension">
    <line x1="176" y1="145" x2="176" y2="105" stroke="#0284c7" stroke-width="3.5" />
    <polygon points="170,108 176,95 182,108" fill="#0284c7" />
    <line x1="244" y1="155" x2="244" y2="115" stroke="#0284c7" stroke-width="3.5" />
    <polygon points="238,118 244,105 250,118" fill="#0284c7" />
    <text x="162" y="122" text-anchor="end" font-size="12" font-weight="bold" fill="#0369a1">T = {_esc(_fmt(tension))} N</text>
    <text x="258" y="122" text-anchor="start" font-size="12" font-weight="bold" fill="#0369a1">T = {_esc(_fmt(tension))} N</text>
  </g>
  <g id="mass-1">
    <rect x="150" y="145" width="52" height="40" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.5" rx="5" />
    <text x="176" y="170" text-anchor="middle" font-size="13" font-weight="bold" fill="#1e3a8a">{_esc(_fmt(mass1_kg))} kg</text>
  </g>
  <g id="mass-2">
    <rect x="218" y="155" width="52" height="46" fill="#dcfce7" stroke="#15803d" stroke-width="2.5" rx="5" />
    <text x="244" y="183" text-anchor="middle" font-size="13" font-weight="bold" fill="#166534">{_esc(_fmt(mass2_kg))} kg</text>
  </g>
  <g id="force-weight">
    <line x1="176" y1="185" x2="176" y2="213" stroke="#dc2626" stroke-width="3.5" />
    <polygon points="170,211 176,223 182,211" fill="#dc2626" />
    <text x="162" y="213" text-anchor="end" font-size="12" font-weight="bold" fill="#b91c1c">m1g = {_esc(_fmt(w1))} N</text>
    <line x1="244" y1="201" x2="244" y2="220" stroke="#dc2626" stroke-width="3.5" />
    <polygon points="238,218 244,230 250,218" fill="#dc2626" />
    <text x="258" y="220" text-anchor="start" font-size="12" font-weight="bold" fill="#b91c1c">m2g = {_esc(_fmt(w2))} N</text>
  </g>
  <g id="force-net">
    <text x="210" y="244" text-anchor="middle" font-size="12" font-weight="bold" fill="#6d28d9">Acceleration a = {_esc(_fmt(accel))} m/s² {_esc(f"({heavier} नीचे)" if accel else "(संतुलन)")}</text>
  </g>
</svg>"""

    return GeneratedDiagram(
        template_type="pulley",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=["pulley-wheel", "mass-1", "mass-2", "force-tension", "force-weight", "force-net"],
        computed_summary={
            "tension_n": tension,
            "acceleration_ms2": accel,
            "w1_n": w1,
            "w2_n": w2,
        },
    )


def generate_force_vectors_svg(
    label: str = "Object",
    right_n: float = 10.0,
    left_n: float = 4.0,
    up_n: float = 20.0,
    down_n: float = 20.0,
    title_hi: str = "Object पर सभी Force Vectors का Free Body Diagram",
) -> GeneratedDiagram:
    """Draw a 4-direction vector diagram (Normal/Weight + Left/Right forces)."""
    if min(right_n, left_n, up_n, down_n) < 0:
        raise ValueError("force magnitudes must be non-negative")
    net_x = round(right_n - left_n, 2)
    net_y = round(up_n - down_n, 2)

    aria_desc = (
        f"{label} पर ऊपर {_fmt(up_n)} N, नीचे {_fmt(down_n)} N, "
        f"दाईं ओर {_fmt(right_n)} N और बाईं ओर {_fmt(left_n)} N के Force लग रहे हैं। "
        f"Horizontal Net Force = {_fmt(net_x)} N और Vertical Net Force = {_fmt(net_y)} N है।"
    )

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 240" role="img" aria-labelledby="vec-title vec-desc">
  <title id="vec-title">{_esc(title_hi)}</title>
  <desc id="vec-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="420" height="240" fill="#f8fafc" rx="12" />
  <g id="block">
    <circle cx="210" cy="120" r="24" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.5" />
    <text x="210" y="125" text-anchor="middle" font-size="12" font-weight="bold" fill="#1e3a8a">{_esc(label)}</text>
  </g>
  <g id="force-up">
    <line x1="210" y1="96" x2="210" y2="42" stroke="#0284c7" stroke-width="3.5" />
    <polygon points="204,45 210,32 216,45" fill="#0284c7" />
    <text x="210" y="24" text-anchor="middle" font-size="12" font-weight="bold" fill="#0369a1">Up / Normal = {_esc(_fmt(up_n))} N</text>
  </g>
  <g id="force-down">
    <line x1="210" y1="144" x2="210" y2="194" stroke="#d97706" stroke-width="3.5" />
    <polygon points="204,191 210,204 216,191" fill="#d97706" />
    <text x="210" y="219" text-anchor="middle" font-size="12" font-weight="bold" fill="#b45309">Down / Weight = {_esc(_fmt(down_n))} N</text>
  </g>
  <g id="force-right">
    <line x1="234" y1="120" x2="310" y2="120" stroke="#16a34a" stroke-width="3.5" />
    <polygon points="307,114 320,120 307,126" fill="#16a34a" />
    <text x="328" y="124" text-anchor="start" font-size="12" font-weight="bold" fill="#15803d">{_esc(_fmt(right_n))} N</text>
  </g>
  <g id="force-left">
    <line x1="186" y1="120" x2="110" y2="120" stroke="#dc2626" stroke-width="3.5" />
    <polygon points="113,114 100,120 113,126" fill="#dc2626" />
    <text x="92" y="124" text-anchor="end" font-size="12" font-weight="bold" fill="#b91c1c">{_esc(_fmt(left_n))} N</text>
  </g>
  <g id="force-net">
    <text x="210" y="235" text-anchor="middle" font-size="12" font-weight="bold" fill="#6d28d9">Net X = {_esc(_fmt(net_x))} N | Net Y = {_esc(_fmt(net_y))} N</text>
  </g>
</svg>"""

    return GeneratedDiagram(
        template_type="force_vectors",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=["block", "force-up", "force-down", "force-right", "force-left", "force-net"],
        computed_summary={"net_x_n": net_x, "net_y_n": net_y},
    )


def _trunc(text: Any, max_len: int = 22) -> str:
    s = str(text or "").strip()
    return s if len(s) <= max_len else s[: max_len - 1].rstrip() + "…"


def generate_venn_diagram_svg(
    left_label: str = "Set A",
    right_label: str = "Set B",
    left_items: List[Any] | None = None,
    right_items: List[Any] | None = None,
    both_items: List[Any] | None = None,
    outside_items: List[Any] | None = None,
    universal_label: str = "U",
    title_hi: str = "Venn Diagram",
) -> GeneratedDiagram:
    """Render a 2-set Venn diagram (ideal for Math Sets, Logic, Biology & Social comparisons)."""
    li = [str(x).strip() for x in (left_items or []) if str(x).strip()][:5]
    ri = [str(x).strip() for x in (right_items or []) if str(x).strip()][:5]
    bi = [str(x).strip() for x in (both_items or []) if str(x).strip()][:5]
    oi = [str(x).strip() for x in (outside_items or []) if str(x).strip()][:5]
    if not (li or ri or bi or oi):
        raise ValueError("venn_diagram needs at least one item in left_items, right_items, both_items, or outside_items")

    def _stack(items: List[str], x: float, y_center: float, fill: str, max_len: int = 16, line_h: float = 16.5) -> str:
        y_start = y_center - ((len(items) - 1) * line_h) / 2.0
        parts = []
        for i, it in enumerate(items):
            clipped = _trunc(it, max_len)
            fsize = 9.2 if len(clipped) >= 13 else (9.8 if len(clipped) >= 10 else 10.6)
            parts.append(
                f'<text x="{x:.1f}" y="{y_start + i * line_h:.1f}" text-anchor="middle" '
                f'dominant-baseline="middle" font-size="{fsize}" font-weight="600" fill="{fill}">{_esc(clipped)}</text>'
            )
        return "".join(parts)

    union_count = len(set(li) | set(ri) | set(bi))
    aria_desc = (
        f"Venn diagram inside universal set {universal_label}. "
        f"{left_label} only: {', '.join(li) or 'none'}. "
        f"Intersection ({left_label} ∩ {right_label}): {', '.join(bi) or 'none (∅)'}. "
        f"{right_label} only: {', '.join(ri) or 'none'}."
        + (f" Outside both sets: {', '.join(oi)}." if oi else "")
    )

    if bi:
        box_h = max(34, len(bi) * 16 + 12)
        box_y = 148 - box_h / 2.0
        inter_svg = (
            f'<text x="260" y="{box_y - 8:.1f}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#92400e">Both</text>'
            f'<rect x="236" y="{box_y:.1f}" width="48" height="{box_h:.1f}" rx="8" fill="#fef3c7" fill-opacity="0.92" stroke="#b45309" stroke-width="1.5" />'
            f'{_stack(bi, 260, 148, "#78350f", max_len=8, line_h=15.0)}'
        )
    else:
        inter_svg = (
            '<text x="260" y="142" text-anchor="middle" font-size="15" font-weight="700" fill="#92400e">∅</text>'
            '<text x="260" y="159" text-anchor="middle" font-size="9.2" font-weight="600" fill="#92400e">None</text>'
        )

    outside_svg = (
        f'<text x="30" y="253" font-size="10.5" font-weight="600" fill="#475569">Outside: {_esc(_trunc(", ".join(oi), 42))}</text>'
        if oi
        else f'<text x="30" y="253" font-size="10.5" font-weight="600" fill="#475569">Union |A ∪ B| = {union_count}</text>'
    )

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 278" role="img" aria-labelledby="venn-title venn-desc">
  <title id="venn-title">{_esc(title_hi)}</title>
  <desc id="venn-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="520" height="278" fill="#f8fafc" rx="12" />
  <text x="260" y="21" text-anchor="middle" font-size="12.5" font-weight="bold" fill="#1e293b">{_esc(_trunc(title_hi, 54))}</text>
  <g id="universal-set">
    <rect x="16" y="32" width="488" height="234" rx="12" fill="#ffffff" stroke="#475569" stroke-width="2" stroke-dasharray="5,4" />
    <text x="28" y="50" font-size="11.5" font-weight="bold" fill="#334155">{_esc(_trunc(universal_label, 18))}</text>
  </g>
  <g id="set-left">
    <circle cx="200" cy="148" r="84" fill="#3b82f6" fill-opacity="0.16" stroke="#1d4ed8" stroke-width="2.5" />
    <text x="174" y="56" text-anchor="middle" font-size="11.5" font-weight="bold" fill="#1e3a8a">{_esc(_trunc(left_label, 18))}</text>
    {_stack(li, 174, 148, "#1e3a8a", max_len=16)}
  </g>
  <g id="set-right">
    <circle cx="320" cy="148" r="84" fill="#f97316" fill-opacity="0.16" stroke="#c2410c" stroke-width="2.5" />
    <text x="346" y="56" text-anchor="middle" font-size="11.5" font-weight="bold" fill="#9a3412">{_esc(_trunc(right_label, 18))}</text>
    {_stack(ri, 346, 148, "#9a3412", max_len=16)}
  </g>
  <g id="intersection">
    {inter_svg}
  </g>
  <g id="outside-items">
    {outside_svg}
  </g>
</svg>"""

    return GeneratedDiagram(
        template_type="venn_diagram",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=["universal-set", "set-left", "set-right", "intersection", "outside-items"],
        computed_summary={
            "left_only": len(li),
            "right_only": len(ri),
            "both": len(bi),
            "union_count": union_count,
        },
    )


def generate_coordinate_graph_svg(
    series: List[Dict[str, Any]] | None = None,
    x_label: str = "x",
    y_label: str = "y",
    highlight_points: List[Dict[str, Any]] | None = None,
    title_hi: str = "Coordinate Graph",
) -> GeneratedDiagram:
    """Render an XY coordinate graph for Math functions, Economics Supply/Demand, or Physics v-t/x-t plots."""
    raw_series = [s for s in (series or []) if isinstance(s, dict) and s.get("points")][:3]
    if not raw_series:
        raise ValueError("coordinate_graph requires at least one series with [[x, y], ...] points")

    cleaned_series: List[Dict[str, Any]] = []
    all_x: List[float] = []
    all_y: List[float] = []
    palette = ["#1d4ed8", "#c2410c", "#047857"]

    for idx, s in enumerate(raw_series):
        pts: List[tuple[float, float]] = []
        for p in s["points"][:40]:
            if isinstance(p, (list, tuple)) and len(p) >= 2:
                px, py = float(p[0]), float(p[1])
                if math.isfinite(px) and math.isfinite(py):
                    pts.append((px, py))
                    all_x.append(px)
                    all_y.append(py)
        if len(pts) >= 2:
            cleaned_series.append(
                {
                    "id": f"series-{idx + 1}",
                    "label": str(s.get("label") or f"Series {idx + 1}"),
                    "color": palette[idx % len(palette)],
                    "points": pts,
                }
            )
    if not cleaned_series:
        raise ValueError("coordinate_graph series must contain at least 2 valid numeric [x, y] points")

    h_pts: List[Dict[str, Any]] = []
    for hp in (highlight_points or [])[:5]:
        if isinstance(hp, dict) and "x" in hp and "y" in hp:
            hx, hy = float(hp["x"]), float(hp["y"])
            h_pts.append({"x": hx, "y": hy, "label": str(hp.get("label") or f"({_fmt(hx)},{_fmt(hy)})")})
            all_x.append(hx)
            all_y.append(hy)

    xmin, xmax = min(all_x), max(all_x)
    ymin, ymax = min(all_y), max(all_y)
    if xmin == xmax:
        xmin, xmax = xmin - 1.0, xmax + 1.0
    if ymin == ymax:
        ymin, ymax = ymin - 1.0, ymax + 1.0
    pad_x = (xmax - xmin) * 0.08
    pad_y = (ymax - ymin) * 0.12
    xmin, xmax = xmin - pad_x, xmax + pad_x
    ymin, ymax = ymin - pad_y, ymax + pad_y

    left, right, top, bottom = 58.0, 428.0, 40.0, 210.0

    def _sx(x: float) -> float:
        return left + ((x - xmin) / (xmax - xmin)) * (right - left)

    def _sy(y: float) -> float:
        return bottom - ((y - ymin) / (ymax - ymin)) * (bottom - top)

    grid_lines = []
    for i in range(5):
        gx = left + i * (right - left) / 4
        gy = top + i * (bottom - top) / 4
        vx = xmin + i * (xmax - xmin) / 4
        vy = ymax - i * (ymax - ymin) / 4
        grid_lines.append(f'<line x1="{gx:.1f}" y1="{top}" x2="{gx:.1f}" y2="{bottom}" stroke="#e2e8f0" stroke-width="1" />')
        grid_lines.append(f'<line x1="{left}" y1="{gy:.1f}" x2="{right}" y2="{gy:.1f}" stroke="#e2e8f0" stroke-width="1" />')
        grid_lines.append(f'<text x="{gx:.1f}" y="{bottom + 14}" text-anchor="middle" font-size="9.5" fill="#475569">{_fmt(vx)}</text>')
        grid_lines.append(f'<text x="{left - 6}" y="{gy + 3:.1f}" text-anchor="end" font-size="9.5" fill="#475569">{_fmt(vy)}</text>')

    zero_x_line = ""
    if xmin <= 0 <= xmax:
        zx = _sx(0)
        zero_x_line = f'<line x1="{zx:.1f}" y1="{top}" x2="{zx:.1f}" y2="{bottom}" stroke="#334155" stroke-width="1.8" />'
    zero_y_line = ""
    if ymin <= 0 <= ymax:
        zy = _sy(0)
        zero_y_line = f'<line x1="{left}" y1="{zy:.1f}" x2="{right}" y2="{zy:.1f}" stroke="#334155" stroke-width="1.8" />'

    series_svgs = []
    legend_svgs = []
    element_ids = ["axes"]
    for idx, s in enumerate(cleaned_series):
        pts_str = " ".join(f"{_sx(px):.1f},{_sy(py):.1f}" for px, py in s["points"])
        series_svgs.append(
            f'<g id="{s["id"]}"><polyline fill="none" stroke="{s["color"]}" stroke-width="3" stroke-linejoin="round" points="{pts_str}" /></g>'
        )
        lx = 62 + idx * 124
        legend_svgs.append(
            f'<rect x="{lx}" y="232" width="12" height="5" rx="2" fill="{s["color"]}" />'
            f'<text x="{lx + 16}" y="238" font-size="10.5" font-weight="600" fill="#1e293b">{_esc(_trunc(s["label"], 16))}</text>'
        )
        element_ids.append(s["id"])

    kp_svg = ""
    if h_pts:
        dots = []
        for hp in h_pts:
            cx, cy = _sx(hp["x"]), _sy(hp["y"])
            dots.append(
                f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="5" fill="#eab308" stroke="#1e293b" stroke-width="1.5" />'
                f'<text x="{min(cx + 8, right - 40):.1f}" y="{max(cy - 8, top + 12):.1f}" font-size="10" font-weight="bold" fill="#78350f">{_esc(_trunc(hp["label"], 14))}</text>'
            )
        kp_svg = f'<g id="key-points">{"".join(dots)}</g>'
        element_ids.append("key-points")

    aria_desc = (
        f"Coordinate graph of {y_label} vs {x_label}. "
        + " ".join(
            f"{s['label']} runs from ({_fmt(s['points'][0][0])}, {_fmt(s['points'][0][1])}) to ({_fmt(s['points'][-1][0])}, {_fmt(s['points'][-1][1])})."
            for s in cleaned_series
        )
        + (" Key points: " + ", ".join(hp["label"] for hp in h_pts) + "." if h_pts else "")
    )

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 250" role="img" aria-labelledby="cg-title cg-desc">
  <title id="cg-title">{_esc(title_hi)}</title>
  <desc id="cg-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="460" height="250" fill="#f8fafc" rx="12" />
  <text x="230" y="21" text-anchor="middle" font-size="12.5" font-weight="bold" fill="#1e293b">{_esc(_trunc(title_hi, 48))}</text>
  <g id="axes">
    <rect x="{left}" y="{top}" width="{right - left}" height="{bottom - top}" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2" />
    {"".join(grid_lines)}
    {zero_x_line}
    {zero_y_line}
    <text x="{(left + right) / 2:.1f}" y="226" text-anchor="middle" font-size="10.5" font-weight="bold" fill="#334155">{_esc(_trunc(x_label, 28))}</text>
    <text x="15" y="{(top + bottom) / 2:.1f}" text-anchor="middle" font-size="10.5" font-weight="bold" fill="#334155" transform="rotate(-90 15 {(top + bottom) / 2:.1f})">{_esc(_trunc(y_label, 22))}</text>
  </g>
  {"".join(series_svgs)}
  {kp_svg}
  {"".join(legend_svgs)}
</svg>"""

    return GeneratedDiagram(
        template_type="coordinate_graph",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=element_ids,
        computed_summary={"series_count": len(cleaned_series), "key_points": len(h_pts)},
    )


def generate_bar_chart_svg(
    bars: List[Dict[str, Any]] | None = None,
    x_label: str = "",
    y_label: str = "Value",
    unit: str = "",
    title_hi: str = "Bar Chart",
) -> GeneratedDiagram:
    """Render a vertical bar chart (ideal for Social Studies, Economics, Geography, Statistics)."""
    cleaned = []
    for b in (bars or [])[:8]:
        if isinstance(b, dict) and b.get("label") is not None and "value" in b:
            val = float(b["value"])
            if math.isfinite(val) and val >= 0:
                cleaned.append((str(b["label"]), val))
    if not cleaned:
        raise ValueError("bar_chart requires at least one bar with non-negative numeric value")

    max_val = max(v for _, v in cleaned) or 1.0
    left, right, top, bottom = 54.0, 434.0, 42.0, 198.0
    chart_w = right - left
    chart_h = bottom - top
    slot = chart_w / len(cleaned)
    bar_w = min(46.0, slot * 0.62)
    colors = ["#1d4ed8", "#c2410c", "#047857", "#6d28d9", "#0369a1", "#b45309", "#be123c", "#334155"]

    bar_svgs = []
    element_ids = ["axes"]
    for i, (lbl, val) in enumerate(cleaned):
        h = (val / max_val) * chart_h
        bx = left + i * slot + (slot - bar_w) / 2
        by = bottom - h
        bid = f"bar-{i + 1}"
        element_ids.append(bid)
        bar_svgs.append(
            f'<g id="{bid}">'
            f'<rect x="{bx:.1f}" y="{by:.1f}" width="{bar_w:.1f}" height="{max(h, 2):.1f}" rx="4" fill="{colors[i % len(colors)]}" />'
            f'<text x="{bx + bar_w / 2:.1f}" y="{by - 5:.1f}" text-anchor="middle" font-size="10" font-weight="bold" fill="#1e293b">{_esc(_fmt(val))}</text>'
            f'<text x="{bx + bar_w / 2:.1f}" y="{bottom + 14}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#334155">{_esc(_trunc(lbl, 11))}</text>'
            f"</g>"
        )

    hi_item = max(cleaned, key=lambda kv: kv[1])
    lo_item = min(cleaned, key=lambda kv: kv[1])
    unit_suffix = f" {unit}" if unit else ""
    aria_desc = (
        f"Bar chart of {title_hi}. "
        + ", ".join(f"{l}: {_fmt(v)}{unit_suffix}" for l, v in cleaned)
        + f". Highest is {hi_item[0]} ({_fmt(hi_item[1])}{unit_suffix}), lowest is {lo_item[0]} ({_fmt(lo_item[1])}{unit_suffix})."
    )
    element_ids.append("summary-stats")

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 245" role="img" aria-labelledby="bc-title bc-desc">
  <title id="bc-title">{_esc(title_hi)}</title>
  <desc id="bc-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="460" height="245" fill="#f8fafc" rx="12" />
  <text x="230" y="22" text-anchor="middle" font-size="12.5" font-weight="bold" fill="#1e293b">{_esc(_trunc(title_hi, 48))}</text>
  <g id="axes">
    <line x1="{left}" y1="{top}" x2="{left}" y2="{bottom}" stroke="#334155" stroke-width="2" />
    <line x1="{left}" y1="{bottom}" x2="{right}" y2="{bottom}" stroke="#334155" stroke-width="2" />
    <line x1="{left}" y1="{top + chart_h / 2:.1f}" x2="{right}" y2="{top + chart_h / 2:.1f}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4,4" />
    <text x="{left - 6}" y="{top + 4}" text-anchor="end" font-size="9.5" fill="#475569">{_fmt(max_val)}</text>
    <text x="{left - 6}" y="{top + chart_h / 2 + 3:.1f}" text-anchor="end" font-size="9.5" fill="#475569">{_fmt(max_val / 2)}</text>
    <text x="{left - 6}" y="{bottom + 3}" text-anchor="end" font-size="9.5" fill="#475569">0</text>
    <text x="14" y="{(top + bottom) / 2:.1f}" text-anchor="middle" font-size="10" font-weight="bold" fill="#334155" transform="rotate(-90 14 {(top + bottom) / 2:.1f})">{_esc(_trunc(f"{y_label} ({unit})" if unit else y_label, 22))}</text>
  </g>
  {"".join(bar_svgs)}
  <g id="summary-stats">
    <text x="230" y="232" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">{_esc(_trunc(x_label or f"High: {hi_item[0]} ({_fmt(hi_item[1])}{unit_suffix}) | Low: {lo_item[0]} ({_fmt(lo_item[1])}{unit_suffix})", 56))}</text>
  </g>
</svg>"""

    return GeneratedDiagram(
        template_type="bar_chart",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=element_ids,
        computed_summary={"count": len(cleaned), "max": hi_item[1], "min": lo_item[1]},
    )


def generate_line_chart_svg(
    labels: List[Any] | None = None,
    values: List[Any] | None = None,
    series: List[Dict[str, Any]] | None = None,
    y_label: str = "Value",
    unit: str = "",
    title_hi: str = "Trend Line Chart",
) -> GeneratedDiagram:
    """Render a category trend line chart (for History, Geography, Economics, Science data)."""
    x_labels = [str(l) for l in (labels or [])][:10]
    raw_series = []
    if series:
        raw_series = [s for s in series if isinstance(s, dict) and s.get("values")][:2]
    elif values:
        raw_series = [{"label": y_label, "values": values}]
    if not raw_series:
        raise ValueError("line_chart requires values or series with numeric values")

    cleaned_series = []
    all_vals: List[float] = []
    colors = ["#1d4ed8", "#c2410c"]
    for i, s in enumerate(raw_series):
        nums = [float(v) for v in s["values"][:10] if math.isfinite(float(v))]
        if len(nums) >= 2:
            cleaned_series.append({"id": f"trend-{i + 1}", "label": str(s.get("label") or f"Trend {i + 1}"), "values": nums, "color": colors[i]})
            all_vals.extend(nums)
    if not cleaned_series:
        raise ValueError("line_chart needs at least 2 numeric points")

    n = max(len(s["values"]) for s in cleaned_series)
    if len(x_labels) < n:
        x_labels = [x_labels[i] if i < len(x_labels) else f"P{i + 1}" for i in range(n)]

    vmin, vmax = min(all_vals), max(all_vals)
    if vmin == vmax:
        vmin, vmax = vmin - 1, vmax + 1
    left, right, top, bottom = 54.0, 428.0, 42.0, 198.0

    def _sx(idx: int) -> float:
        return left + (idx / max(n - 1, 1)) * (right - left)

    def _sy(v: float) -> float:
        return bottom - ((v - vmin) / (vmax - vmin)) * (bottom - top)

    element_ids = ["axes"]
    lines_svg = []
    dots_svg = []
    legend_svg = []
    for si, s in enumerate(cleaned_series):
        pts = " ".join(f"{_sx(i):.1f},{_sy(v):.1f}" for i, v in enumerate(s["values"]))
        lines_svg.append(f'<g id="{s["id"]}"><polyline fill="none" stroke="{s["color"]}" stroke-width="3" points="{pts}" /></g>')
        element_ids.append(s["id"])
        for i, v in enumerate(s["values"]):
            cx, cy = _sx(i), _sy(v)
            dots_svg.append(
                f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="4.5" fill="{s["color"]}" stroke="#ffffff" stroke-width="1.5" />'
                f'<text x="{cx:.1f}" y="{cy - 8:.1f}" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#1e293b">{_fmt(v)}</text>'
            )
        legend_svg.append(
            f'<rect x="{70 + si * 165}" y="230" width="12" height="5" rx="2" fill="{s["color"]}" />'
            f'<text x="{86 + si * 165}" y="236" font-size="10.5" font-weight="600" fill="#1e293b">{_esc(_trunc(s["label"], 20))}</text>'
        )
    element_ids.append("data-points")

    x_ticks = "".join(
        f'<text x="{_sx(i):.1f}" y="{bottom + 15}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#334155">{_esc(_trunc(x_labels[i], 9))}</text>'
        for i in range(n)
    )
    unit_suffix = f" {unit}" if unit else ""
    aria_desc = f"Trend line chart of {title_hi}. " + " ".join(
        f"{s['label']}: starts at {_fmt(s['values'][0])}{unit_suffix} ({x_labels[0]}), ends at {_fmt(s['values'][-1])}{unit_suffix} ({x_labels[len(s['values'])-1]})."
        for s in cleaned_series
    )

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 248" role="img" aria-labelledby="lc-title lc-desc">
  <title id="lc-title">{_esc(title_hi)}</title>
  <desc id="lc-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="460" height="248" fill="#f8fafc" rx="12" />
  <text x="230" y="22" text-anchor="middle" font-size="12.5" font-weight="bold" fill="#1e293b">{_esc(_trunc(title_hi, 48))}</text>
  <g id="axes">
    <line x1="{left}" y1="{top}" x2="{left}" y2="{bottom}" stroke="#334155" stroke-width="2" />
    <line x1="{left}" y1="{bottom}" x2="{right}" y2="{bottom}" stroke="#334155" stroke-width="2" />
    <text x="{left - 6}" y="{top + 4}" text-anchor="end" font-size="9.5" fill="#475569">{_fmt(vmax)}</text>
    <text x="{left - 6}" y="{bottom + 3}" text-anchor="end" font-size="9.5" fill="#475569">{_fmt(vmin)}</text>
    {x_ticks}
  </g>
  {"".join(lines_svg)}
  <g id="data-points">{"".join(dots_svg)}</g>
  {"".join(legend_svg)}
</svg>"""

    return GeneratedDiagram(
        template_type="line_chart",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=element_ids,
        computed_summary={"series_count": len(cleaned_series), "points": n},
    )


def generate_timeline_svg(
    events: List[Dict[str, Any]] | None = None,
    title_hi: str = "Historical Timeline",
) -> GeneratedDiagram:
    """Render a chronological timeline (ideal for History, Social Studies, Literature, Evolution)."""
    cleaned = [
        {"year": str(e.get("year") or ""), "title": str(e.get("title") or ""), "note": str(e.get("note") or "")}
        for e in (events or [])[:6]
        if isinstance(e, dict) and (e.get("year") or e.get("title"))
    ]
    if len(cleaned) < 2:
        raise ValueError("timeline requires at least 2 events with year/title")

    n = len(cleaned)
    left, right, spine_y = 48.0, 412.0, 128.0
    accent = ["#1d4ed8", "#c2410c", "#047857", "#6d28d9", "#0369a1", "#b45309"]
    element_ids = ["spine"]
    cards = []

    for i, ev in enumerate(cleaned):
        cx = left + (i / (n - 1)) * (right - left)
        above = i % 2 == 0
        col = accent[i % len(accent)]
        eid = f"event-{i + 1}"
        element_ids.append(eid)
        box_w = min(116.0, max(78.0, (right - left) / n * 1.45))
        bx = max(12.0, min(448.0 - box_w, cx - box_w / 2))
        by = 44.0 if above else 158.0
        stem_y2 = by + 56.0 if above else by
        cards.append(
            f'<g id="{eid}">'
            f'<line x1="{cx:.1f}" y1="{spine_y}" x2="{cx:.1f}" y2="{stem_y2:.1f}" stroke="{col}" stroke-width="2" />'
            f'<circle cx="{cx:.1f}" cy="{spine_y}" r="6.5" fill="{col}" stroke="#ffffff" stroke-width="2" />'
            f'<rect x="{bx:.1f}" y="{by:.1f}" width="{box_w:.1f}" height="56" rx="8" fill="#ffffff" stroke="{col}" stroke-width="1.8" />'
            f'<text x="{bx + box_w / 2:.1f}" y="{by + 16:.1f}" text-anchor="middle" font-size="10.5" font-weight="bold" fill="{col}">{_esc(_trunc(ev["year"], 12))}</text>'
            f'<text x="{bx + box_w / 2:.1f}" y="{by + 33:.1f}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#1e293b">{_esc(_trunc(ev["title"], 16))}</text>'
            f'<text x="{bx + box_w / 2:.1f}" y="{by + 47:.1f}" text-anchor="middle" font-size="8.5" fill="#475569">{_esc(_trunc(ev["note"], 18))}</text>'
            f"</g>"
        )

    aria_desc = "Timeline of " + title_hi + ": " + "; ".join(f"{e['year']} — {e['title']}" + (f" ({e['note']})" if e['note'] else "") for e in cleaned) + "."

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 236" role="img" aria-labelledby="tl-title tl-desc">
  <title id="tl-title">{_esc(title_hi)}</title>
  <desc id="tl-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="460" height="236" fill="#f8fafc" rx="12" />
  <text x="230" y="24" text-anchor="middle" font-size="12.5" font-weight="bold" fill="#1e293b">{_esc(_trunc(title_hi, 48))}</text>
  <g id="spine">
    <line x1="28" y1="{spine_y}" x2="432" y2="{spine_y}" stroke="#334155" stroke-width="3.5" stroke-linecap="round" />
    <polygon points="432,{spine_y - 6} 444,{spine_y} 432,{spine_y + 6}" fill="#334155" />
  </g>
  {"".join(cards)}
</svg>"""

    return GeneratedDiagram(
        template_type="timeline",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=element_ids,
        computed_summary={"events_count": n},
    )


def generate_concept_flow_svg(
    nodes: List[Dict[str, Any]] | None = None,
    layout: str = "horizontal",
    title_hi: str = "Concept Flow Diagram",
) -> GeneratedDiagram:
    """Render a step/process/cycle flowchart (for CS, Biology, Chemistry, Civics, Geography, Economics)."""
    cleaned = [
        {"label": str(n.get("label") or ""), "detail": str(n.get("detail") or "")}
        for n in (nodes or [])[:6]
        if isinstance(n, dict) and n.get("label")
    ]
    if len(cleaned) < 2:
        raise ValueError("concept_flow requires at least 2 nodes with label")

    n = len(cleaned)
    colors = ["#1d4ed8", "#047857", "#c2410c", "#6d28d9", "#0369a1", "#b45309"]
    node_svgs = []
    conn_svgs = []
    element_ids = []

    if layout == "cycle" and n >= 3:
        cx0, cy0, rx, ry = 230.0, 130.0, 135.0, 68.0
        centers = []
        for i in range(n):
            ang = -math.pi / 2 + (2 * math.pi * i) / n
            centers.append((cx0 + rx * math.cos(ang), cy0 + ry * math.sin(ang)))
        for i, nd in enumerate(cleaned):
            cx, cy = centers[i]
            nx, ny = centers[(i + 1) % n]
            col = colors[i % len(colors)]
            nid = f"node-{i + 1}"
            element_ids.append(nid)
            node_svgs.append(
                f'<g id="{nid}">'
                f'<rect x="{cx - 56:.1f}" y="{cy - 24:.1f}" width="112" height="48" rx="10" fill="#ffffff" stroke="{col}" stroke-width="2" />'
                f'<text x="{cx:.1f}" y="{cy - 3:.1f}" text-anchor="middle" font-size="10.5" font-weight="bold" fill="{col}">{_esc(_trunc(nd["label"], 16))}</text>'
                f'<text x="{cx:.1f}" y="{cy + 12:.1f}" text-anchor="middle" font-size="8.8" fill="#475569">{_esc(_trunc(nd["detail"], 18))}</text>'
                f"</g>"
            )
            conn_svgs.append(
                f'<line x1="{cx:.1f}" y1="{cy:.1f}" x2="{nx:.1f}" y2="{ny:.1f}" stroke="#64748b" stroke-width="2.2" stroke-dasharray="4,3" />'
            )
    else:
        # Clean horizontal row (up to 4) or 2-row grid (5-6)
        cols = n if n <= 4 else 3
        rows = math.ceil(n / cols)
        box_w = min(116.0, (416.0 - (cols - 1) * 20.0) / cols)
        box_h = 66.0 if rows == 1 else 62.0
        total_w = cols * box_w + (cols - 1) * 20.0
        start_x = (460.0 - total_w) / 2.0
        start_y = 92.0 if rows == 1 else 52.0
        positions = []
        for i, nd in enumerate(cleaned):
            r, c = divmod(i, cols)
            bx = start_x + c * (box_w + 20.0)
            by = start_y + r * (box_h + 30.0)
            positions.append((bx, by))
            col = colors[i % len(colors)]
            nid = f"node-{i + 1}"
            element_ids.append(nid)
            node_svgs.append(
                f'<g id="{nid}">'
                f'<rect x="{bx:.1f}" y="{by:.1f}" width="{box_w:.1f}" height="{box_h:.1f}" rx="10" fill="#ffffff" stroke="{col}" stroke-width="2" />'
                f'<text x="{bx + box_w / 2:.1f}" y="{by + 25:.1f}" text-anchor="middle" font-size="10.5" font-weight="bold" fill="{col}">{_esc(_trunc(nd["label"], 16))}</text>'
                f'<text x="{bx + box_w / 2:.1f}" y="{by + 44:.1f}" text-anchor="middle" font-size="9" fill="#475569">{_esc(_trunc(nd["detail"], 18))}</text>'
                f"</g>"
            )
            if i > 0:
                px, py = positions[i - 1]
                if r == (i - 1) // cols:
                    ax1, ax2, ay = px + box_w + 2, bx - 4, by + box_h / 2
                    conn_svgs.append(
                        f'<line x1="{ax1:.1f}" y1="{ay:.1f}" x2="{ax2:.1f}" y2="{ay:.1f}" stroke="#334155" stroke-width="2.2" />'
                        f'<polygon points="{ax2 - 3:.1f},{ay - 4:.1f} {ax2 + 4:.1f},{ay:.1f} {ax2 - 3:.1f},{ay + 4:.1f}" fill="#334155" />'
                    )
                else:
                    mx = px + box_w / 2
                    conn_svgs.append(
                        f'<line x1="{mx:.1f}" y1="{py + box_h + 2:.1f}" x2="{bx + box_w / 2:.1f}" y2="{by - 4:.1f}" stroke="#64748b" stroke-width="2" stroke-dasharray="4,3" />'
                    )

    element_ids.append("connectors")
    aria_desc = f"Concept flow ({layout}) for {title_hi}: " + " → ".join(
        f"{nd['label']}" + (f" ({nd['detail']})" if nd["detail"] else "") for nd in cleaned
    ) + "."

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 236" role="img" aria-labelledby="cf-title cf-desc">
  <title id="cf-title">{_esc(title_hi)}</title>
  <desc id="cf-desc">{_esc(aria_desc)}</desc>
  <rect x="0" y="0" width="460" height="236" fill="#f8fafc" rx="12" />
  <text x="230" y="24" text-anchor="middle" font-size="12.5" font-weight="bold" fill="#1e293b">{_esc(_trunc(title_hi, 48))}</text>
  <g id="connectors">{"".join(conn_svgs)}</g>
  {"".join(node_svgs)}
</svg>"""

    return GeneratedDiagram(
        template_type="concept_flow",
        svg_markup=svg,
        aria_description=aria_desc,
        element_ids=element_ids,
        computed_summary={"nodes_count": n, "layout": layout},
    )


SUPPORTED_DIAGRAM_TYPES = (
    "horizontal_block",
    "inclined_plane",
    "pulley",
    "force_vectors",
    "venn_diagram",
    "coordinate_graph",
    "bar_chart",
    "line_chart",
    "timeline",
    "concept_flow",
)


def render_parametric_diagram(
    template_type: str,
    params: Dict[str, Any],
    title_hi: str = "",
) -> GeneratedDiagram:
    """Dispatcher called by the AI compiler to generate a guaranteed-valid accessible SVG for any subject."""
    if template_type == "horizontal_block":
        return generate_horizontal_block_svg(
            mass_kg=float(params.get("mass_kg", 2.0)),
            force_right_n=float(params.get("force_right_n", 10.0)),
            force_left_n=float(params.get("force_left_n", 4.0)),
            friction_n=float(params.get("friction_n", 0.0)),
            title_hi=title_hi or "Block पर Horizontal Forces का Free Body Diagram",
        )
    if template_type == "inclined_plane":
        return generate_inclined_plane_svg(
            mass_kg=float(params.get("mass_kg", 5.0)),
            angle_deg=float(params.get("angle_deg", 30.0)),
            friction_n=float(params.get("friction_n", 0.0)),
            title_hi=title_hi or "Inclined Plane पर Block का Free Body Diagram",
        )
    if template_type == "pulley":
        return generate_pulley_svg(
            mass1_kg=float(params.get("mass1_kg", 3.0)),
            mass2_kg=float(params.get("mass2_kg", 5.0)),
            title_hi=title_hi or "Pulley System में Tension और Weight",
        )
    if template_type == "venn_diagram":
        return generate_venn_diagram_svg(
            left_label=str(params.get("left_label", "Set A")),
            right_label=str(params.get("right_label", "Set B")),
            left_items=params.get("left_items"),
            right_items=params.get("right_items"),
            both_items=params.get("both_items"),
            outside_items=params.get("outside_items"),
            universal_label=str(params.get("universal_label", "U")),
            title_hi=title_hi or "Venn Diagram",
        )
    if template_type == "coordinate_graph":
        return generate_coordinate_graph_svg(
            series=params.get("series"),
            x_label=str(params.get("x_label", "x")),
            y_label=str(params.get("y_label", "y")),
            highlight_points=params.get("highlight_points"),
            title_hi=title_hi or "Coordinate Graph",
        )
    if template_type == "bar_chart":
        return generate_bar_chart_svg(
            bars=params.get("bars"),
            x_label=str(params.get("x_label", "")),
            y_label=str(params.get("y_label", "Value")),
            unit=str(params.get("unit", "")),
            title_hi=title_hi or "Bar Chart",
        )
    if template_type == "line_chart":
        return generate_line_chart_svg(
            labels=params.get("labels"),
            values=params.get("values"),
            series=params.get("series"),
            y_label=str(params.get("y_label", "Value")),
            unit=str(params.get("unit", "")),
            title_hi=title_hi or "Trend Line Chart",
        )
    if template_type == "timeline":
        return generate_timeline_svg(
            events=params.get("events"),
            title_hi=title_hi or "Timeline",
        )
    if template_type == "concept_flow":
        return generate_concept_flow_svg(
            nodes=params.get("nodes"),
            layout=str(params.get("layout", "horizontal")),
            title_hi=title_hi or "Concept Flow Diagram",
        )
    return generate_force_vectors_svg(
        label=str(params.get("label", "Object")),
        right_n=float(params.get("right_n", 10.0)),
        left_n=float(params.get("left_n", 4.0)),
        up_n=float(params.get("up_n", 20.0)),
        down_n=float(params.get("down_n", 20.0)),
        title_hi=title_hi or "Force Vectors का Free Body Diagram",
    )


if __name__ == "__main__":
    # Built-in self-test: verifies all 10 parametric SVG templates render cleanly
    demo_specs = [
        ("horizontal_block", {"mass_kg": 4, "force_right_n": 20, "force_left_n": 8}),
        ("inclined_plane", {"mass_kg": 5, "angle_deg": 30, "friction_n": 5}),
        ("pulley", {"mass1_kg": 3, "mass2_kg": 5}),
        ("force_vectors", {"label": "2 kg", "right_n": 12, "left_n": 4, "up_n": 20, "down_n": 20}),
        ("venn_diagram", {"left_label": "Even", "right_label": "Prime", "left_items": ["4", "6", "8"], "both_items": ["2"], "right_items": ["3", "5", "7"], "outside_items": ["1", "9"]}),
        ("coordinate_graph", {"x_label": "Quantity", "y_label": "Price", "series": [{"label": "Demand", "points": [[1, 9], [5, 5], [9, 1]]}, {"label": "Supply", "points": [[1, 1], [5, 5], [9, 9]]}], "highlight_points": [{"x": 5, "y": 5, "label": "Equilibrium"}]}),
        ("bar_chart", {"y_label": "Literacy", "unit": "%", "bars": [{"label": "1981", "value": 43.6}, {"label": "1991", "value": 52.2}, {"label": "2001", "value": 64.8}, {"label": "2011", "value": 74.0}]}),
        ("line_chart", {"labels": ["2000", "2005", "2010", "2015", "2020"], "values": [320, 410, 560, 740, 890], "y_label": "GDP", "unit": "B"}),
        ("timeline", {"events": [{"year": "1919", "title": "Rowlatt Act", "note": "Civil protest"}, {"year": "1930", "title": "Dandi March", "note": "Salt Satyagraha"}, {"year": "1942", "title": "Quit India", "note": "Mass movement"}]}),
        ("concept_flow", {"layout": "horizontal", "nodes": [{"label": "Sunlight", "detail": "Chlorophyll"}, {"label": "Water + CO2", "detail": "Inputs"}, {"label": "Glucose", "detail": "Energy"}, {"label": "Oxygen", "detail": "Released"}]}),
    ]
    print("Running Parametric SVG Generator self-test (10 templates):")
    for ttype, p in demo_specs:
        d = render_parametric_diagram(ttype, p)
        print(f"  [OK] {d.template_type:16s} | svg_chars={len(d.svg_markup)} | ids={d.element_ids}")