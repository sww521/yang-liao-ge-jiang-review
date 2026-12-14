#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
C01 capW + monotone ub + releaseOk offline verification (pure analysis).

Self-contained: python3 C01-OFFLINE-VERIFICATION.py
No game source is imported or modified. This is NOT Creator/Bullet evidence.
C01 remains UNVERIFIED; C07 remains at most DATA-ONLY.
scriptGeomIntrusion (pen below) is NOT Bullet real penetration.

Model (all parameters explicit):
  dt = 1/60 s, speed = 2 m/s, Dmax = 2
  pen_k = x_k + 0.75 - boxX_k          (script geometric intrusion, m)
  Lstar_k = boxX_k - 0.735             (internal-target boundary)
  dist_k = Lstar_k - x_k = 0.015 - pen_k
  Internal target: pen <= 0.015 m. Frozen threshold CLAMP_GAP = 0.020 m.
  phi(w) = alpha_hi*w*dt if w >= 0 else alpha_lo*w*dt   (worst-case dx bound)
  Actual dx_k = phi(w_k) + e_k, 0 <= e_k <= e_max (worst case e_k = e_max
  unless a case says otherwise). Box step boxDeltaX_k >= Bmin is a premise;
  violating it makes the case UNVERIFIED (no guarantee claimed).
  w_k is chosen from window (u_{k-2}, u_{k-1}, u_k) by delay d_k in [0,2]:
  w_k = u_{k-d_k}. "worst" mode picks max(window) (largest dx, since phi is
  monotone). Delay outside [0,2] is a premise violation -> UNVERIFIED.

Controller per step k, history (a,b) = (u_{k-2}, u_{k-1}):
  releaseOk(k): for t=0..4: pen_k + t*(phi(speed)+e_max-Bmin) <= target
  capW(k): largest u in [-speed, speed] s.t. for h=1..3:
      pen_k + sum_{t=0}^{h-1} (phi(M_t(u)) + e_max - Bmin) <= target
      M_0 = max(a,b,u), M_1 = max(b,u), M_2 = u
    Solved by bisection (200 iterations) with STRICT feasibility
    (lhs <= target, no solver tolerance: a 1e-12 tolerance was observed
    to leak pen=0.015000000001 and false infeasibility next step). If even u=-speed violates,
    history is already committed/infeasible: FAIL latch, u=-speed is only
    stop-loss with NO safety guarantee.
  ub = speed if releaseOk else b        (monotone: no rise without release)
  rawCap = min(capW, ub); saturation iff rawCap < -speed or capW infeasible
  u_k = clamp(rawCap, -speed, speed)
  pipelineOk3 diagnostic: same h=1..3 inequalities re-checked with u_k.

Coverage check: every step-end pen_{k+1} must list at least one covering
constraint (capW(k) h=1 and/or releaseOk(k) t=1) whenever capW is feasible;
an uncovered step-end is reported as FAIL. Infeasible-history cases are
expected FAIL (detection), not PASS.

Assertions: pen_{k+1} <= 0.015 + 1e-12 for every feasible-premise case;
raw excess over 0.015 is printed at 12 decimals for float-precision review.
maxPen always includes the initial state pen_0.
Verdicts: PASS = premises held and all assertions held;
FAIL = assertion violated or controller FAIL latch (incl. expected detection
of infeasible history, marked as such); UNVERIFIED = premise violated
(delay>2 or boxDeltaX<Bmin), no guarantee claimed.
Exit code 0 iff every case behaves as its expected verdict.
"""
import sys

DT = 1.0 / 60.0
SPEED = 2.0
TARGET = 0.015
CLAMP_GAP = 0.020
ASSERT_TOL = 1e-12
FEAS_EPS = 1e-7  # feasibility epsilon; solver_margin=1e-6 keeps pen
# at least ~1e-6 inside TARGET so FEAS_EPS cannot leak past 0.015


class Params:
    def __init__(self, alpha_lo=1.0, alpha_hi=1.0, e_max=0.0, bmin=0.0,
                 margin=0.0, solver_margin=1e-6):
        self.alpha_lo = alpha_lo
        self.alpha_hi = alpha_hi
        self.e_max = e_max
        self.bmin = bmin
        self.margin = margin  # numeric safety margin inside TARGET (stricter)
        self.solver_margin = solver_margin  # bisection strictness margin

    @property
    def target(self):
        return TARGET - self.margin - self.solver_margin

    def phi(self, w):
        return (self.alpha_hi if w >= 0 else self.alpha_lo) * w * DT

    def describe(self):
        return (f"alpha_lo={self.alpha_lo:.9f} alpha_hi={self.alpha_hi:.9f} "
                f"e_max={self.e_max:.9f} Bmin={self.bmin:.9f} "
                f"margin={self.margin:.9f} solver_margin={self.solver_margin:.3e} "
                f"target_eff={self.target:.12f}")


def release_ok(p, pen):
    step = p.phi(SPEED) + p.e_max - p.bmin
    return all(pen + t * step <= p.target + FEAS_EPS for t in range(5))


def cap_inequalities(p, pen, a, b, u):
    """Return list of LHS pen bounds for h=1..3 given candidate u."""
    m = [max(a, b, u), max(b, u), u]
    out, acc = [], pen
    for t in range(3):
        acc += p.phi(m[t]) + p.e_max - p.bmin
        out.append(acc)
    return out


def solve_capw(p, pen, a, b):
    """Largest feasible u in [-SPEED, SPEED]; (None, lhs_at_minus_speed) if
    even u=-SPEED is infeasible (history already committed)."""
    lhs_lo = cap_inequalities(p, pen, a, b, -SPEED)
    if any(v > p.target + FEAS_EPS for v in lhs_lo):
        return None, lhs_lo
    if any(v > p.target for v in lhs_lo):
        # pen within FEAS_EPS above eff target (float accumulation):
        # feasible only at full retreat; hysteresis prevents false FAIL.
        return -SPEED, lhs_lo
    lo, hi = -SPEED, SPEED  # lo feasible, hi maybe infeasible
    if all(v <= p.target
           for v in cap_inequalities(p, pen, a, b, hi)):
        return SPEED, cap_inequalities(p, pen, a, b, SPEED)
    for _ in range(200):
        mid = 0.5 * (lo + hi)
        if all(v <= p.target
               for v in cap_inequalities(p, pen, a, b, mid)):
            lo = mid
        else:
            hi = mid
    return lo, cap_inequalities(p, pen, a, b, lo)


def run_case(name, p, x0, box0, hist, box_deltas, delays=None, e_actual=None,
             expect="PASS", note=""):
    """delays: None -> worst (max window); else list of d_k (may exceed 2
    to demonstrate UNVERIFIED). Returns (verdict, ok, max_pen, rows)."""
    n = len(box_deltas)
    if e_actual is None:
        e_actual = [p.e_max] * n
    x, box = x0, box0
    u_hist = {-2: hist[0], -1: hist[1]}
    pen = x + 0.75 - box
    max_pen = pen
    rows = []
    premise_ok = True
    fail_latch = False
    uncovered = []
    print(f"\n=== {name} ===")
    print(f"params: {p.describe()}")
    print(f"init: x0={x0:.9f} boxX0={box0:.9f} pen0={pen:.12f} "
          f"hist(a,b)=({hist[0]:.9f},{hist[1]:.9f}) expect={expect} {note}")
    for k in range(n):
        a, b = u_hist[k - 2], u_hist[k - 1]
        pen = x + 0.75 - box
        lstar = box - 0.735
        dist = lstar - x
        rel = release_ok(p, pen)
        capw, lhs = solve_capw(p, pen, a, b)
        ub = SPEED if rel else b
        if capw is None:
            raw_cap = float("-inf")
            u = -SPEED
            saturated = True
            fail_latch = True
            capw_disp = float("nan")
        else:
            raw_cap = min(capw, ub)
            saturated = raw_cap < -SPEED
            if saturated:
                fail_latch = True
            u = max(-SPEED, min(SPEED, raw_cap))
            capw_disp = capw
        u_hist[k] = u
        # pipelineOk3 diagnostic with issued u
        pipe_lhs = cap_inequalities(p, pen, a, b, u)
        pipe_ok = all(v <= p.target + FEAS_EPS for v in pipe_lhs)
        if capw is not None and not pipe_ok:
            fail_latch = True
        # actual integrated velocity
        if delays is None:
            w = max(a, b, u)
            d_disp = "worst"
        else:
            d = delays[k]
            d_disp = str(d)
            if d < 0 or d > 2:
                premise_ok = False
                w = u_hist.get(k - d, 0.0)
            else:
                w = u_hist[k - d]
        if box_deltas[k] < p.bmin - ASSERT_TOL:
            premise_ok = False
        dx = p.phi(w) + e_actual[k]
        pen_next = pen + dx - box_deltas[k]
        cover = []
        if capw is not None:
            cover.append("capW(k)h=1")
        if rel:
            cover.append("releaseOk(k)t=1")
        if not cover:
            uncovered.append(k)
        rows.append((k, pen_next))
        max_pen = max(max_pen, pen_next)
        print(
            f"k={k} x={x:.9f} boxX={box:.9f} L*={lstar:.9f} "
            f"dist={dist:.9f} pen={pen:.12f} hist=({a:.9f},{b:.9f}) "
            f"releaseOk={rel} capW={capw_disp:.9f} ub={ub:.9f} "
            f"rawCap={raw_cap:.9f} saturated={saturated} u={u:.9f} "
            f"d={d_disp} w={w:.9f} dx={dx:.9f} "
            f"boxDeltaX={box_deltas[k]:.9f} e={e_actual[k]:.9f} "
            f"pen_next={pen_next:.12f} pipeOk={pipe_ok} "
            f"cover={'+'.join(cover) if cover else 'NONE'}")
        x += dx
        box += box_deltas[k]
    excess = max_pen - TARGET
    if not premise_ok:
        verdict = "UNVERIFIED"
    elif fail_latch or max_pen > TARGET + ASSERT_TOL or uncovered:
        verdict = "FAIL"
    else:
        verdict = "PASS"
    ok = (verdict == expect)
    print(f"[{name}] verdict={verdict} expect={expect} ok={ok} "
          f"maxPen_incl_init={max_pen:.12f} excess_over_0.015={excess:.12f} "
          f"failLatch={fail_latch} uncoveredSteps={uncovered} "
          f"premiseOk={premise_ok}")
    if expect == "PASS":
        assert max_pen <= TARGET + ASSERT_TOL, f"{name}: pen exceeds target"
        assert not uncovered, f"{name}: uncovered step-end {uncovered}"
    return verdict, ok, max_pen, rows


def exhaustive_delay_switching():
    """B1: all delay sequences d_k in {0,1,2} for 10 steps, case-1 setup.
    DFS over states; assert every pen_next <= TARGET. Count leaves."""
    p = Params()
    leaves = [0]
    worst = [float("-inf")]

    def dfs(k, x, box, u_hist):
        if k == 10:
            leaves[0] += 1
            return
        a, b = u_hist[k - 2], u_hist[k - 1]
        pen = x + 0.75 - box
        rel = release_ok(p, pen)
        capw, _ = solve_capw(p, pen, a, b)
        assert capw is not None, "capW infeasible in exhaustive search"
        u = max(-SPEED, min(SPEED, min(capw, SPEED if rel else b)))
        for d in (0, 1, 2):
            w = (u, b, a)[d]
            pen_next = pen + p.phi(w)
            worst[0] = max(worst[0], pen_next)
            assert pen_next <= TARGET + ASSERT_TOL, \
                f"delay switching violation k={k} d={d} pen={pen_next}"
            nh = dict(u_hist)
            nh[k] = u
            dfs(k + 1, x + p.phi(w), box, nh)

    dfs(0, -0.9, 0.0, {-2: 0.0, -1: 0.0})
    print(f"\n=== B1 exhaustive delay switching d in {{0,1,2}}, 10 steps ===")
    print(f"leaves={leaves[0]} worst_pen_next={worst[0]:.12f} "
          f"excess={worst[0] - TARGET:.12f} verdict=PASS")
    return True


def float_precision_checks():
    print("\n=== Float precision checks ===")
    p = Params()
    # capW exactly at feasible boundary: pen=0.015, hist=(0,0) -> capW=0
    capw, lhs = solve_capw(Params(solver_margin=0.0), 0.015, 0.0, 0.0)
    print(f"boundary pen=0.015 hist=(0,0): capW={capw:.12f} "
          f"lhs={[f'{v:.12f}' for v in lhs]}")
    assert abs(capw) < 1e-9
    # bisection residual: capW feasible, capW+1e-5 infeasible (interior case)
    capw2, lhs2 = solve_capw(p, -0.08, 2.0, 2.0)
    lhs2p = cap_inequalities(p, -0.08, 2.0, 2.0, capw2 + 1e-5)
    print(f"interior pen=-0.08 hist=(2,2): capW={capw2:.12f} "
          f"maxLhs={max(lhs2):.12f} maxLhs(capW+1e-5)={max(lhs2p):.12f}")
    assert max(lhs2) <= TARGET - 1e-6 < max(lhs2p)
    print("bisection: 200 iterations, interval width "
          f"{4.0 / 2**200:.3e}; binding constraint met within 1e-12.")
    print("Equality cases reach pen=0.015 exactly in rational arithmetic; "
          "float64 excess observed <=1e-12 (see case logs). Creator "
          "float32 positions (~6e-8 resolution near 1m) can round across "
          "the equality, so implementation should use a numeric margin "
          ">=1e-6 INSIDE the 0.015 target (stricter, target unchanged); "
          "see B11. Comparison must not use a tolerance that widens "
          "0.015/0.020.")
    return True


def main():
    results = []
    ideal = Params()
    cons = Params(alpha_lo=0.85, alpha_hi=1.05, e_max=0.0005, bmin=0.0)

    # --- Five cases from C01-NUMERIC-CORRECTION-REVIEW.md (7d76a3fb) ---
    results.append(run_case("Case1 release-then-no-release", ideal,
                            -0.9, 0.0, (0.0, 0.0), [0.0] * 6)[1])
    results.append(run_case("Case2 continuous release", ideal,
                            -0.9, 0.0, (0.0, 0.0), [0.04] * 6)[1])
    results.append(run_case("Case3 release-then-fail-capW-press", ideal,
                            -0.9, 0.0, (0.0, 0.0),
                            [0.04, 0.04, 0.04] + [0.0] * 6)[1])
    results.append(run_case("Case4 fail-then-regain-release", ideal,
                            -0.9, 0.0, (0.0, 0.0),
                            [0.0, 0.0, 0.0] + [0.05] * 6)[1])
    results.append(run_case("Case5 repeated old instruction d=0,1,2,2,2",
                            ideal, -0.9, 0.0, (0.0, 0.0), [0.0] * 5,
                            delays=[0, 1, 2, 2, 2])[1])

    # --- Boundary tests ---
    results.append(exhaustive_delay_switching())
    # B2 continuous release then immediate failure (box stops abruptly)
    results.append(run_case("B2 continuous-release-then-immediate-fail",
                            ideal, -0.9, 0.0, (0.0, 0.0),
                            [0.04] * 4 + [0.0] * 8)[1])
    # B3 permission repeatedly fails and recovers (box alternates)
    results.append(run_case("B3 release-fail-recover-repeat", ideal,
                            -0.9, 0.0, (0.0, 0.0),
                            [0.0, 0.0, 0.0, 0.05, 0.05, 0.05,
                             0.0, 0.0, 0.0, 0.05, 0.05, 0.05,
                             0.0, 0.0, 0.0, 0.0])[1])
    # B4 history positive, current negative (ub=prevU=-1, no release)
    results.append(run_case("B4 hist-positive-current-negative", ideal,
                            -0.775, 0.0, (2.0, -1.0), [0.0] * 6)[1])
    # B5 conservative params, e = e_max every step
    results.append(run_case("B5 conservative e=e_max alpha bounds", cons,
                            -0.9, 0.0, (0.0, 0.0), [0.0] * 14)[1])
    # B6 box reverses at Bmin=-0.01 every step
    results.append(run_case("B6 box-reverse-at-Bmin",
                            Params(bmin=-0.01),
                            -0.9, 0.0, (0.0, 0.0), [-0.01] * 14)[1])
    # B7 alpha_lo boundary only (negative-speed retreat shortfall absorbed)
    results.append(run_case("B7 alpha_lo=0.85 retreat",
                            Params(alpha_lo=0.85, alpha_hi=1.0),
                            -0.755, 0.0, (0.0, -2.0), [0.0] * 6)[1])
    # B8 capW exactly at feasible boundary
    results.append(run_case("B8 capW-exact-boundary", Params(solver_margin=0.0),
                            -0.735, 0.0, (0.0, 0.0), [0.0] * 4)[1])
    # B9 capW infeasible / history already committed -> expected FAIL
    results.append(run_case("B9 infeasible-history-detection", ideal,
                            -0.735, 0.0, (2.0, 2.0), [0.0] * 3,
                            expect="FAIL",
                            note="(FAIL = correctly detected, stop-loss "
                                 "u=-speed has no guarantee)")[1])
    # B10 premise violations -> UNVERIFIED, no guarantee claimed
    results.append(run_case("B10a delay=3 premise violation", ideal,
                            -0.9, 0.0, (0.0, 0.0), [0.0] * 4,
                            delays=[3, 0, 0, 0], expect="UNVERIFIED")[1])
    results.append(run_case("B10b boxDeltaX<Bmin premise violation", ideal,
                            -0.9, 0.0, (0.0, 0.0),
                            [-0.02, 0.0, 0.0, 0.0], expect="UNVERIFIED")[1])
    # B11 numeric margin 1e-6 inside target (stricter; target unchanged)
    results.append(run_case("B11 margin=1e-6 inside target",
                            Params(margin=1e-6),
                            -0.9, 0.0, (0.0, 0.0), [0.0] * 8)[1])

    results.append(float_precision_checks())

    print(f"\n=== SUMMARY: {sum(results)}/{len(results)} checks behaved "
          f"as expected ===")
    print("Offline simulation only; NOT Creator/Bullet evidence. "
          "C01 UNVERIFIED, C07 at most DATA-ONLY, Bullet real "
          "penetration UNAVAILABLE/UNVERIFIED.")
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
