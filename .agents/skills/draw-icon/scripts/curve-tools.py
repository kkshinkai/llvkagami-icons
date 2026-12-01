#!/usr/bin/env python3
"""Zero-dependency curve geometry tools for @llvkagami/icons.

Subcommands:
  audit <svg...>    Audit cubic Bezier paths for curvature saddles, spikes, and G1 H/V->C jumps.
  g2-bowl           Solve an exact two-segment G2-continuous horizontal-to-vertical bowl.
"""

from __future__ import annotations

import argparse
import math
import re
import sys
from typing import Iterable, List, Tuple

Point = Tuple[float, float]


def eval_cubic(p0: Point, p1: Point, p2: Point, p3: Point, t: float) -> Tuple[float, float, float]:
    u = 1.0 - t
    x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
    y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
    dx = 3 * u**2 * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t**2 * (p3[0] - p2[0])
    dy = 3 * u**2 * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t**2 * (p3[1] - p2[1])
    ddx = 6 * u * (p2[0] - 2 * p1[0] + p0[0]) + 6 * t * (p3[0] - 2 * p2[0] + p1[0])
    ddy = 6 * u * (p2[1] - 2 * p1[1] + p0[1]) + 6 * t * (p3[1] - 2 * p2[1] + p1[1])
    denom = (dx * dx + dy * dy) ** 1.5
    k = abs(dx * ddy - dy * ddx) / denom if denom > 1e-12 else 0.0
    return x, y, k


def parse_path_segments(d: str) -> List[Tuple[str, Tuple[Point, ...]]]:
    tokens = re.findall(r"[MLHVCSQTAZmlhvcsqtaz]|-?\d*\.?\d+", d)
    i = 0
    cur: Point = (0.0, 0.0)
    start: Point = (0.0, 0.0)
    cmd = ""
    segs: List[Tuple[str, Tuple[Point, ...]]] = []

    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
            if cmd in "Zz":
                cur = start
                segs.append(("Z", (cur,)))
                continue
        if cmd == "M":
            cur = (float(tokens[i]), float(tokens[i + 1]))
            start = cur
            i += 2
            cmd = "L"
            segs.append(("M", (cur,)))
        elif cmd == "L":
            nxt = (float(tokens[i]), float(tokens[i + 1]))
            segs.append(("L", (cur, nxt)))
            cur = nxt
            i += 2
        elif cmd == "H":
            nxt = (float(tokens[i]), cur[1])
            segs.append(("H", (cur, nxt)))
            cur = nxt
            i += 1
        elif cmd == "V":
            nxt = (cur[0], float(tokens[i]))
            segs.append(("V", (cur, nxt)))
            cur = nxt
            i += 1
        elif cmd == "C":
            p1 = (float(tokens[i]), float(tokens[i + 1]))
            p2 = (float(tokens[i + 2]), float(tokens[i + 3]))
            p3 = (float(tokens[i + 4]), float(tokens[i + 5]))
            segs.append(("C", (cur, p1, p2, p3)))
            cur = p3
            i += 6
        elif cmd == "Q":
            p1 = (float(tokens[i]), float(tokens[i + 1]))
            p2 = (float(tokens[i + 2]), float(tokens[i + 3]))
            segs.append(("Q", (cur, p1, p2)))
            cur = p2
            i += 4
        elif cmd == "A":
            nxt = (float(tokens[i + 5]), float(tokens[i + 6]))
            segs.append(("A", (cur, nxt)))
            cur = nxt
            i += 7
        else:
            i += 1
    return segs


def audit_file(path: str, strict_g1: bool = False) -> List[str]:
    text = open(path, encoding="utf-8").read()
    warnings: List[str] = []
    for p_idx, d in enumerate(re.findall(r'd="([^"]+)"', text)):
        segs = parse_path_segments(d)
        c_idx = 0
        for s_idx, (kind, pts) in enumerate(segs):
            if kind != "C":
                continue
            p0, p1, p2, p3 = pts
            ks = [eval_cubic(p0, p1, p2, p3, j / 20.0)[2] for j in range(21)]
            kmin = min(ks[2:19])
            kends_min = min(ks[0], ks[-1])
            saddle = (kmin < kends_min * 0.85) and (max(ks) > 0.35)
            dk0 = abs(ks[1] - ks[0]) / 0.05
            dk1 = abs(ks[-1] - ks[-2]) / 0.05
            spike = max(dk0, dk1) > 0.9

            prev_kind = segs[s_idx - 1][0] if s_idx > 0 else ""
            g1_jump = strict_g1 and prev_kind in ("H", "V") and ks[0] > 0.02
            if saddle or spike or g1_jump:
                flags = []
                if saddle:
                    flags.append("saddle")
                if spike:
                    flags.append("spike")
                if g1_jump:
                    flags.append(f"g1_jump({prev_kind}->C, k0={ks[0]:.3f})")
                warnings.append(
                    f"  path[{p_idx}] C{c_idx}: k=[{ks[0]:.2f}, mid={ks[10]:.2f}, {ks[-1]:.2f}] "
                    f"max={max(ks):.2f} dk=({dk0:.2f},{dk1:.2f}) [{', '.join(flags)}]"
                )
            c_idx += 1
    return warnings


def cmd_audit(args: argparse.Namespace) -> int:
    total_issues = 0
    for path in args.files:
        issues = audit_file(path, strict_g1=args.strict_g1)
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

    p_audit = sub.add_parser("audit", help="Audit SVG cubic curves for saddles, spikes, and G1 jumps")
    p_audit.add_argument("files", nargs="+", help="SVG files to inspect")
    p_audit.add_argument("--strict-g1", action="store_true", help="Flag H/V -> C joins with k(0) > 0.02")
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
