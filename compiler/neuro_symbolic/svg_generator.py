"""
VidyaCompile v2 — Deterministic Parametric Accessible SVG Generator (Person A)
Renders physically accurate, screen-reader-friendly Free Body Diagrams (FBDs)
from structured numeric parameters instead of letting an LLM freehand raw SVG.

Supported template_type values (matching compiler/schemas.py):
  - "horizontal_block"
  - "inclined_plane"
  - "pulley"
  - "force_vectors"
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


def render_parametric_diagram(
    template_type: str,
    params: Dict[str, Any],
    title_hi: str = "",
) -> GeneratedDiagram:
    """Dispatcher called by the AI compiler to generate a guaranteed-valid SVG."""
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
    return generate_force_vectors_svg(
        label=str(params.get("label", "Object")),
        right_n=float(params.get("right_n", 10.0)),
        left_n=float(params.get("left_n", 4.0)),
        up_n=float(params.get("up_n", 20.0)),
        down_n=float(params.get("down_n", 20.0)),
        title_hi=title_hi or "Force Vectors का Free Body Diagram",
    )


if __name__ == "__main__":
    # Built-in self-test: verifies all 4 parametric SVG templates render cleanly
    demo_specs = [
        ("horizontal_block", {"mass_kg": 4, "force_right_n": 20, "force_left_n": 8}),
        ("inclined_plane", {"mass_kg": 5, "angle_deg": 30, "friction_n": 5}),
        ("pulley", {"mass1_kg": 3, "mass2_kg": 5}),
        ("force_vectors", {"label": "2 kg", "right_n": 12, "left_n": 4, "up_n": 20, "down_n": 20}),
    ]
    print("Running Parametric SVG Generator self-test:")
    for ttype, p in demo_specs:
        d = render_parametric_diagram(ttype, p)
        print(f"  [OK] {d.template_type:16s} | svg_chars={len(d.svg_markup)} | ids={d.element_ids} | summary={d.computed_summary}")