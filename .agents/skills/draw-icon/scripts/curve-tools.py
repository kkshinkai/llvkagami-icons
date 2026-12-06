#!/usr/bin/env python3
"""Zero-dependency curve geometry tools for @llvkagami/icons.

Subcommands:
  audit <svg...>    Audit SVG paths (C, Q, A, L/H/V) for curvature defects, broken G1 joins,
                    G2 curvature jumps (--smooth), pinched radii, and tip tangent alignment (--ray-to).
  g2-bowl           Solve an exact two-segment G2-continuous horizontal-to-vertical bowl.
"""

from __future__ import annotations

import argparse
import math
import re
import sys
from typing import Iterable, List, Optional, Tuple

Point = Tuple[float, float]
Segment = Tuple[str, tuple]


def svg_arc_to_center(
    x1: float,
    y1: float,
    rx: float,
    ry: float,
    phi_deg: float,
    large_arc: int,
    sweep: int,
    x2: float,
    y2: float,
) -> Optional[Tuple[float, float, float, float, float, float, float]]:
    """Convert SVG endpoint arc parameterization to center parameterization (W3C SVG 1.1 F.6.5-6)."""
    rx, ry = abs(rx), abs(ry)
    if rx < 1e-9 or ry < 1e-9 or (abs(x1 - x2) < 1e-9 and abs(y1 - y2) < 1e-9):
        return None
    phi = math.radians(phi_deg)
    cp, sp = math.cos(phi), math.sin(phi)
    dx2, dy2 = (x1 - x2) / 2.0, (y1 - y2) / 2.0
    x1p = cp * dx2 + sp * dy2
    y1p = -sp * dx2 + cp * dy2

    lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
    if lam > 1.0:
        s = math.sqrt(lam)
        rx *= s
        ry *= s

    num = max(0.0, rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p)
    den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
    coef = math.sqrt(num / den) if den > 1e-12 else 0.0
    if bool(large_arc) == bool(sweep):
        coef = -coef
    cxp = coef * (rx * y1p / ry)
    cyp = coef * (-ry * x1p / rx)

    cx = cp * cxp - sp * cyp + (x1 + x2) / 2.0
    cy = sp * cxp + cp * cyp + (y1 + y2) / 2.0

    def vec_ang(ux: float, uy: float, vx: float, vy: float) -> float:
        return math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)

    ux, uy = (x1p - cxp) / rx, (y1p - cyp) / ry
    vx, vy = (-x1p - cxp) / rx, (-y1p - cyp) / ry
    t1 = vec_ang(1.0, 0.0, ux, uy)
    dt = vec_ang(ux, uy, vx, vy)
    if not sweep and dt > 0.0:
        dt -= 2.0 * math.pi
    elif sweep and dt < 0.0:
        dt += 2.0 * math.pi
    return cx, cy, rx, ry, phi, t1, dt


def eval_segment(seg: Segment, t: float) -> Tuple[float, float, float, float, float]:
    """Return (x, y, tx, ty, signed_kappa) along segment at parameter t in [0, 1]."""
    kind, data = seg
    if kind in ("L", "H", "V"):
        p0, p1 = data
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]
        length = math.hypot(dx, dy)
        if length < 1e-9:
            return p0[0], p0[1], 0.0, 0.0, 0.0
        return p0[0] + t * dx, p0[1] + t * dy, dx / length, dy / length, 0.0

    if kind == "C":
        p0, p1, p2, p3 = data
        u = 1.0 - t
        x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
        dx = 3 * u**2 * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t**2 * (p3[0] - p2[0])
        dy = 3 * u**2 * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t**2 * (p3[1] - p2[1])
        ddx = 6 * u * (p2[0] - 2 * p1[0] + p0[0]) + 6 * t * (p3[0] - 2 * p2[0] + p1[0])
        ddy = 6 * u * (p2[1] - 2 * p1[1] + p0[1]) + 6 * t * (p3[1] - 2 * p2[1] + p1[1])
        spd = math.hypot(dx, dy)
        if spd < 1e-9:
            return x, y, 0.0, 0.0, 0.0
        k = (dx * ddy - dy * ddx) / (spd**3)
        return x, y, dx / spd, dy / spd, k

    if kind == "Q":
        p0, p1, p2 = data
        u = 1.0 - t
        x = u**2 * p0[0] + 2 * u * t * p1[0] + t**2 * p2[0]
        y = u**2 * p0[1] + 2 * u * t * p1[1] + t**2 * p2[1]
        dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0])
        dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1])
        ddx = 2 * (p2[0] - 2 * p1[0] + p0[0])
        ddy = 2 * (p2[1] - 2 * p1[1] + p0[1])
        spd = math.hypot(dx, dy)
        if spd < 1e-9:
            return x, y, 0.0, 0.0, 0.0
        k = (dx * ddy - dy * ddx) / (spd**3)
        return x, y, dx / spd, dy / spd, k

    if kind == "A":
        p0, rx, ry, rot, la, sw, p1 = data
        center = svg_arc_to_center(p0[0], p0[1], rx, ry, rot, la, sw, p1[0], p1[1])
        if center is None:
            return p0[0], p0[1], 0.0, 0.0, 0.0
        cx, cy, rx, ry, phi, t1, dt = center
        th = t1 + t * dt
        cp, sp = math.cos(phi), math.sin(phi)
        ct, st = math.cos(th), math.sin(th)
        x = cx + cp * rx * ct - sp * ry * st
        y = cy + sp * rx * ct + cp * ry * st
        dx = (-cp * rx * st - sp * ry * ct) * dt
        dy = (-sp * rx * st + cp * ry * ct) * dt
        ddx = (-cp * rx * ct + sp * ry * st) * (dt * dt)
        ddy = (-sp * rx * ct - cp * ry * st) * (dt * dt)
        spd = math.hypot(dx, dy)
        if spd < 1e-9:
            return x, y, 0.0, 0.0, 0.0
        k = (dx * ddy - dy * ddx) / (spd**3)
        return x, y, dx / spd, dy / spd, k

    return 0.0, 0.0, 0.0, 0.0, 0.0


def eval_cubic(p0: Point, p1: Point, p2: Point, p3: Point, t: float) -> Tuple[float, float, float]:
    """Backwards-compatible helper returning (x, y, |kappa|)."""
    x, y, _, _, k = eval_segment(("C", (p0, p1, p2, p3)), t)
    return x, y, abs(k)


def parse_path_segments(d: str) -> List[Segment]:
    tokens = re.findall(r"[MLHVCSQTAZmlhvcsqtaz]|-?\d*\.?\d+(?:[eE][+-]?\d+)?", d)
    i = 0
    cur: Point = (0.0, 0.0)
    start: Point = (0.0, 0.0)
    prev_c2: Optional[Point] = None
    prev_q1: Optional[Point] = None
    cmd = ""
    segs: List[Segment] = []

    def pt(dx: float, dy: float, rel: bool) -> Point:
        return (cur[0] + dx, cur[1] + dy) if rel else (dx, dy)

    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
            if cmd in "Zz":
                if math.hypot(cur[0] - start[0], cur[1] - start[1]) > 1e-4:
                    segs.append(("L", (cur, start)))
                cur = start
                prev_c2 = None
                prev_q1 = None
                segs.append(("Z", (cur,)))
                continue

        rel = cmd.islower()
        upper = cmd.upper()

        if upper == "M":
            cur = pt(float(tokens[i]), float(tokens[i + 1]), rel)
            start = cur
            i += 2
            cmd = "l" if rel else "L"
            prev_c2 = None
            prev_q1 = None
            segs.append(("M", (cur,)))
        elif upper == "L":
            nxt = pt(float(tokens[i]), float(tokens[i + 1]), rel)
            segs.append(("L", (cur, nxt)))
            cur = nxt
            prev_c2 = None
            prev_q1 = None
            i += 2
        elif upper == "H":
            x = cur[0] + float(tokens[i]) if rel else float(tokens[i])
            nxt = (x, cur[1])
            segs.append(("H", (cur, nxt)))
            cur = nxt
            prev_c2 = None
            prev_q1 = None
            i += 1
        elif upper == "V":
            y = cur[1] + float(tokens[i]) if rel else float(tokens[i])
            nxt = (cur[0], y)
            segs.append(("V", (cur, nxt)))
            cur = nxt
            prev_c2 = None
            prev_q1 = None
            i += 1
        elif upper == "C":
            p1 = pt(float(tokens[i]), float(tokens[i + 1]), rel)
            p2 = pt(float(tokens[i + 2]), float(tokens[i + 3]), rel)
            p3 = pt(float(tokens[i + 4]), float(tokens[i + 5]), rel)
            segs.append(("C", (cur, p1, p2, p3)))
            prev_c2 = p2
            prev_q1 = None
            cur = p3
            i += 6
        elif upper == "S":
            p1 = (2 * cur[0] - prev_c2[0], 2 * cur[1] - prev_c2[1]) if prev_c2 is not None else cur
            p2 = pt(float(tokens[i]), float(tokens[i + 1]), rel)
            p3 = pt(float(tokens[i + 2]), float(tokens[i + 3]), rel)
            segs.append(("C", (cur, p1, p2, p3)))
            prev_c2 = p2
            prev_q1 = None
            cur = p3
            i += 4
        elif upper == "Q":
            p1 = pt(float(tokens[i]), float(tokens[i + 1]), rel)
            p2 = pt(float(tokens[i + 2]), float(tokens[i + 3]), rel)
            segs.append(("Q", (cur, p1, p2)))
            prev_q1 = p1
            prev_c2 = None
            cur = p2
            i += 4
        elif upper == "T":
            p1 = (2 * cur[0] - prev_q1[0], 2 * cur[1] - prev_q1[1]) if prev_q1 is not None else cur
            p2 = pt(float(tokens[i]), float(tokens[i + 1]), rel)
            segs.append(("Q", (cur, p1, p2)))
            prev_q1 = p1
            prev_c2 = None
            cur = p2
            i += 2
        elif upper == "A":
            rx = float(tokens[i])
            ry = float(tokens[i + 1])
            rot = float(tokens[i + 2])
            la = int(float(tokens[i + 3]))
            sw = int(float(tokens[i + 4]))
            nxt = pt(float(tokens[i + 5]), float(tokens[i + 6]), rel)
            segs.append(("A", (cur, rx, ry, rot, la, sw, nxt)))
            cur = nxt
            prev_c2 = None
            prev_q1 = None
            i += 7
        else:
            i += 1
    return segs


def count_sign_changes(values: List[float], eps: float = 1e-3) -> int:
    signs: List[int] = []
    for v in values:
        if v > eps:
            if not signs or signs[-1] != 1:
                signs.append(1)
        elif v < -eps:
            if not signs or signs[-1] != -1:
                signs.append(-1)
    return max(0, len(signs) - 1)


def audit_file(
    path: str,
    strict_g1: bool = False,
    smooth: bool = False,
    path_idx: Optional[int] = None,
    ray_to: Optional[Point] = None,
    verbose: bool = False,
) -> Tuple[List[str], List[str]]:
    """Return (warnings, info_lines) for an SVG file."""
    text = open(path, encoding="utf-8").read()
    warnings: List[str] = []
    infos: List[str] = []
    paths = re.findall(r'd="([^"]+)"', text)

    if path_idx is not None and (path_idx < 0 or path_idx >= len(paths)):
        warnings.append(f"  path[{path_idx}] out of range (file has {len(paths)} <path> element(s))")
        return warnings, infos

    target_indices = [path_idx] if path_idx is not None else list(range(len(paths)))

    for p_idx in target_indices:
        d = paths[p_idx]
        segs = parse_path_segments(d)
        drawable: List[Tuple[int, Segment]] = [
            (s_idx, seg) for s_idx, seg in enumerate(segs) if seg[0] not in ("M", "Z")
        ]
        if not drawable:
            continue

        all_signed_k: List[float] = []
        max_abs_k = 0.0
        max_join_dtheta = 0.0
        max_join_dk = 0.0
        xs: List[float] = []
        ys: List[float] = []

        # 1. Intra-segment curvature analysis (C, Q, A)
        for seg_num, (s_idx, seg) in enumerate(drawable):
            kind = seg[0]
            samples = [eval_segment(seg, j / 40.0) for j in range(41)]
            for sx, sy, _, _, _ in samples:
                xs.append(sx)
                ys.append(sy)
            ks = [s[4] for s in samples]
            abs_ks = [abs(k) for k in ks]
            all_signed_k.extend(ks)
            seg_max_k = max(abs_ks)
            max_abs_k = max(max_abs_k, seg_max_k)

            flags: List[str] = []
            if kind in ("C", "Q"):
                inflections = count_sign_changes(ks)
                if inflections >= 2:
                    flags.append(f"multi_inflection({inflections})")
                if inflections == 0:
                    kmin = min(abs_ks[4:37])
                    kends_min = min(abs_ks[0], abs_ks[-1])
                    if (kmin < kends_min * 0.85) and (seg_max_k > 0.35):
                        flags.append("saddle")
                dk0 = abs(ks[2] - ks[0]) / 0.05
                dk1 = abs(ks[-1] - ks[-3]) / 0.05
                if max(dk0, dk1) > 0.9:
                    flags.append(f"spike(dk={max(dk0, dk1):.2f})")

                prev_kind = segs[s_idx - 1][0] if s_idx > 0 else ""
                if strict_g1 and prev_kind in ("H", "V", "L") and abs_ks[0] > 0.02:
                    flags.append(f"g1_jump({prev_kind}->{kind}, k0={ks[0]:+.3f})")

            if smooth and seg_max_k > 0.625:
                flags.append(f"pinched_radius(r_min={1.0 / seg_max_k:.2f}<1.60)")

            if flags:
                warnings.append(
                    f"  path[{p_idx}] seg[{seg_num}]({kind}): "
                    f"k=[{ks[0]:+.3f}, mid={ks[20]:+.3f}, {ks[-1]:+.3f}] "
                    f"max|k|={seg_max_k:.3f} [{', '.join(flags)}]"
                )
            elif smooth or verbose:
                infos.append(
                    f"  path[{p_idx}] seg[{seg_num}]({kind}): "
                    f"k=[{ks[0]:+.3f}, mid={ks[20]:+.3f}, {ks[-1]:+.3f}] max|k|={seg_max_k:.3f}"
                )

        # 2. Inter-segment join analysis (G1 tangent & G2 signed curvature)
        for s_idx in range(1, len(segs)):
            prev_seg = segs[s_idx - 1]
            curr_seg = segs[s_idx]
            k1, k2 = prev_seg[0], curr_seg[0]
            if k1 in ("M", "Z") or k2 in ("M", "Z"):
                continue
            involves_curve = k1 in ("C", "Q", "A") or k2 in ("C", "Q", "A")
            if not involves_curve and not smooth:
                continue

            x1, y1, tx1, ty1, kv1 = eval_segment(prev_seg, 1.0)
            _, _, tx2, ty2, kv2 = eval_segment(curr_seg, 0.0)
            if (tx1 == 0.0 and ty1 == 0.0) or (tx2 == 0.0 and ty2 == 0.0):
                continue

            dot = max(-1.0, min(1.0, tx1 * tx2 + ty1 * ty2))
            dtheta = math.degrees(math.acos(dot))
            dk = abs(kv1 - kv2)
            max_join_dtheta = max(max_join_dtheta, dtheta)
            max_join_dk = max(max_join_dk, dk)

            join_flags: List[str] = []
            if smooth:
                if dtheta > 1.0:
                    join_flags.append(f"broken_g1(dtheta={dtheta:.2f}deg)")
                if dk > 0.08:
                    join_flags.append(f"g2_jump(k={kv1:+.3f}->{kv2:+.3f}, dk={dk:.3f})")
            else:
                if involves_curve and 5.0 < dtheta < 50.0:
                    join_flags.append(f"broken_g1(dtheta={dtheta:.2f}deg)")

            if join_flags:
                warnings.append(
                    f"  path[{p_idx}] join({k1}->{k2} at ({x1:.2f},{y1:.2f})): [{', '.join(join_flags)}]"
                )
            elif smooth or verbose:
                infos.append(
                    f"  path[{p_idx}] join({k1}->{k2} at ({x1:.2f},{y1:.2f})): "
                    f"dtheta={dtheta:.2f}deg, k={kv1:+.3f}->{kv2:+.3f} (dk={dk:.3f})"
                )

        if smooth or verbose:
            w = max(xs) - min(xs) if xs else 0.0
            h = max(ys) - min(ys) if ys else 0.0
            r_min = (1.0 / max_abs_k) if max_abs_k > 1e-6 else float("inf")
            total_inflections = count_sign_changes(all_signed_k)
            infos.append(
                f"  path[{p_idx}] summary: bbox={w:.2f}x{h:.2f}, inflections={total_inflections}, "
                f"r_min={r_min:.2f}, max_dtheta={max_join_dtheta:.2f}deg, max_dk={max_join_dk:.3f}"
            )

    # 3. Optional tip tangent-ray alignment check
    if ray_to is not None and paths:
        r_idx = path_idx if path_idx is not None else len(paths) - 1
        segs = parse_path_segments(paths[r_idx])
        drawable = [seg for seg in segs if seg[0] not in ("M", "Z")]
        if drawable:
            ex, ey, tx, ty, _ = eval_segment(drawable[-1], 1.0)
            vx, vy = ray_to[0] - ex, ray_to[1] - ey
            proj = vx * tx + vy * ty
            perp = abs(vx * ty - vy * tx)
            ray_flags: List[str] = []
            if proj < 1.2:
                ray_flags.append(f"gap_too_small({proj:.2f}<1.20)")
            if perp > 0.15:
                ray_flags.append(f"ray_misaligned(perp={perp:.3f}>0.15)")
            msg = (
                f"  path[{r_idx}] ray_to({ray_to[0]:.2f},{ray_to[1]:.2f}): "
                f"end=({ex:.2f},{ey:.2f}), gap={proj:.2f}, perp={perp:.3f}"
            )
            if ray_flags:
                warnings.append(f"{msg} [{', '.join(ray_flags)}]")
            else:
                infos.append(f"{msg} [OK]")

    return warnings, infos


def parse_point_arg(value: str) -> Point:
    parts = value.split(",")
    if len(parts) != 2:
        raise argparse.ArgumentTypeError("Expected 'x,y' coordinate pair")
    return float(parts[0]), float(parts[1])


def cmd_audit(args: argparse.Namespace) -> int:
    total_issues = 0
    for path in args.files:
        issues, infos = audit_file(
            path,
            strict_g1=args.strict_g1,
            smooth=args.smooth,
            path_idx=args.path,
            ray_to=args.ray_to,
            verbose=args.verbose,
        )
        if infos and (args.smooth or args.verbose or args.ray_to is not None):
            print(f"REPORT {path}:")
            for line in infos:
                print(line)
        if issues:
            total_issues += len(issues)
            print(f"FLAGGED {path}:")
            for line in issues:
                print(line)
    if total_issues == 0:
        print(f"OK: audited {len(args.files)} file(s), 0 curvature defects found.")
        return 0
    return 1


def solve_g2_bowl(
    x0: float,
    x_apex: float,
    y_top: float,
    y_bot: float,
    x1_f: float,
    x2_f: float,
    xm_f: float,
    ym_f: float,
    b2_f: float,
) -> Tuple[str, List[float]]:
    W = x_apex - x0
    ym_box = (y_top + y_bot) / 2.0
    H = ym_box - y_top

    x1, x2 = W * x1_f, W * x2_f
    xm, ym = W * xm_f, H * ym_f
    b2 = H * b2_f

    vx, vy = xm - x2, ym
    L1 = math.hypot(vx, vy)
    ux, uy = vx / L1, vy / L1
    k1_end = (2.0 / 3.0) * (ym * (x2 - x1)) / (L1**3)
    q2x, q2y = W, H - b2
    cross = abs(ux * (q2y - ym) - uy * (q2x - xm))
    L2 = math.sqrt((2.0 / 3.0) * cross / k1_end)
    q1x, q1y = xm + L2 * ux, ym + L2 * uy

    P0 = (x0, y_top)
    P1 = (x0 + x1, y_top)
    P2 = (x0 + x2, y_top)
    M = (x0 + xm, y_top + ym)
    Q1 = (x0 + q1x, y_top + q1y)
    Q2 = (x_apex, ym_box - b2)
    Q3 = (x_apex, ym_box)

    def mir(p: Point) -> Point:
        return (p[0], 2.0 * ym_box - p[1])

    def fmt(p: Point) -> str:
        def num(v: float) -> str:
            s = f"{round(v, 2):.2f}".rstrip("0").rstrip(".")
            return s if s else "0"
        return f"{num(p[0])} {num(p[1])}"

    d = (
        f"C{fmt(P1)} {fmt(P2)} {fmt(M)}"
        f"C{fmt(Q1)} {fmt(Q2)} {fmt(Q3)}"
        f"C{fmt(mir(Q2))} {fmt(mir(Q1))} {fmt(mir(M))}"
        f"C{fmt(mir(P2))} {fmt(mir(P1))} {fmt(mir(P0))}"
    )

    ks1 = [eval_cubic(P0, P1, P2, M, i / 10.0)[2] for i in range(11)]
    ks2 = [eval_cubic(M, Q1, Q2, Q3, i / 10.0)[2] for i in range(11)]
    return d, ks1 + ks2[1:]


def cmd_g2_bowl(args: argparse.Namespace) -> int:
    presets = {
        "p": (0.10, 0.34, 0.55, 0.12, 0.36),
        "b": (0.10, 0.34, 0.56, 0.12, 0.35),
    }
    x1_f, x2_f, xm_f, ym_f, b2_f = presets[args.preset]
    if args.b2_f is not None:
        b2_f = args.b2_f
    d, ks = solve_g2_bowl(
        args.x0, args.x_apex, args.y_top, args.y_bot, x1_f, x2_f, xm_f, ym_f, b2_f
    )
    print(f"SVG bowl segments:\n  {d}")
    print(f"Curvature k(0 -> apex): {[round(v, 3) for v in ks[::2]]}")
    return 0


def main(argv: Iterable[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Curve geometry utilities for @llvkagami/icons")
    sub = parser.add_subparsers(dest="command", required=True)

    p_audit = sub.add_parser(
        "audit",
        help="Audit SVG paths (C, Q, A, L/H/V) for curvature defects, G1/G2 joins, and tip rays",
    )
    p_audit.add_argument("files", nargs="+", help="SVG files to inspect")
    p_audit.add_argument("--strict-g1", action="store_true", help="Flag H/V/L -> C joins with |k(0)| > 0.02")
    p_audit.add_argument(
        "--smooth",
        action="store_true",
        help="Enforce full-path G1 (dtheta<=1deg), G2 (dk<=0.08), and r_min>=1.6 on organic/freehand paths",
    )
    p_audit.add_argument("--path", type=int, default=None, help="Audit only <path> index N (0-based)")
    p_audit.add_argument(
        "--ray-to",
        type=parse_point_arg,
        default=None,
        help="Verify terminal tangent ray points at target tip 'x,y' with clean gap",
    )
    p_audit.add_argument("--verbose", action="store_true", help="Print per-segment and per-join metrics")
    p_audit.set_defaults(func=cmd_audit)

    p_bowl = sub.add_parser("g2-bowl", help="Solve a symmetric two-segment G2-continuous bowl")
    p_bowl.add_argument("--x0", type=float, required=True, help="Horizontal departure x where curve starts")
    p_bowl.add_argument("--x-apex", type=float, required=True, help="Right apex x")
    p_bowl.add_argument("--y-top", type=float, required=True, help="Top horizontal line y")
    p_bowl.add_argument("--y-bot", type=float, required=True, help="Bottom horizontal line y")
    p_bowl.add_argument("--preset", choices=("p", "b"), default="p", help="Preset tuned for P or B bowls")
    p_bowl.add_argument("--b2-f", type=float, default=None, help="Optional override for vertical apex handle fraction")
    p_bowl.set_defaults(func=cmd_g2_bowl)

    args = parser.parse_args(list(argv) if argv is not None else None)
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
