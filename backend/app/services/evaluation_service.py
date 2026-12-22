from __future__ import annotations

import re

from app.services.validator import DEADLINE_MISSING, OWNER_MISSING, STOPWORDS


def _tokens(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]+", (text or "").lower())
    return {w for w in words if len(w) > 2 and w not in STOPWORDS}


def _similarity(a: str, b: str) -> float:
    ta = _tokens(a)
    tb = _tokens(b)
    if not ta or not tb:
        return 0.0
    inter = len(ta & tb)
    union = len(ta | tb)
    jaccard = inter / max(1, union)
    containment = inter / max(1, min(len(ta), len(tb)))
    return round(0.55 * containment + 0.45 * jaccard, 3)


def _safe_div(num: float, den: float) -> float | None:
    if den == 0:
        return None
    return round(num / den, 4)


def _prf(tp: int, fp: int, fn: int) -> dict:
    precision = _safe_div(tp, tp + fp)
    recall = _safe_div(tp, tp + fn)
    if precision is not None and recall is not None and (precision + recall) > 0:
        f1 = round(2 * precision * recall / (precision + recall), 4)
    else:
        f1 = 0.0 if (precision is not None and recall is not None) else None
    return {
        "true_positives": tp,
        "false_positives": fp,
        "false_negatives": fn,
        "precision": precision,
        "recall": recall,
        "f1_score": f1,
    }


def _match_owner(gt_owner: str, pred_owner: str) -> bool:
    g = (gt_owner or OWNER_MISSING).strip().lower()
    p = (pred_owner or OWNER_MISSING).strip().lower()
    if g in {"", "none", "tbd", "not specified", OWNER_MISSING.lower()}:
        return p in {"", "none", "tbd", "not specified", OWNER_MISSING.lower()}
    return g == p or g in p or p in g


def _match_deadline(gt_dl: str, pred_dl: str) -> bool:
    g = (gt_dl or DEADLINE_MISSING).strip().lower()
    p = (pred_dl or DEADLINE_MISSING).strip().lower()
    if g in {"", "none", "tbd", "not specified", DEADLINE_MISSING.lower()}:
        return p in {"", "none", "tbd", "not specified", DEADLINE_MISSING.lower()}
    if g == p:
        return True
    # Match ISO date substring
    iso_g = re.search(r"\d{4}-\d{2}-\d{2}", g)
    iso_p = re.search(r"\d{4}-\d{2}-\d{2}", p)
    if iso_g and iso_p:
        return iso_g.group(0) == iso_p.group(0)
    return g in p or p in g


def evaluate_extraction(
    gt_decisions: list[str],
    pred_decisions: list[dict],
    gt_actions: list[dict],
    pred_actions: list[dict],
    threshold: float = 0.35,
) -> dict:
    """
    Compare predicted decisions and action items against manual ground truth.
    Safely handles zero denominators and returns item-level match diagnostics.
    """
    # --- Decisions matching (greedy best bipartite match) ---
    used_pred_d: set[int] = set()
    dec_matches = []
    dec_missed = []

    for g_text in gt_decisions:
        g_clean = g_text.strip()
        if not g_clean:
            continue
        best_idx = -1
        best_sim = 0.0
        for idx, p in enumerate(pred_decisions):
            if idx in used_pred_d:
                continue
            sim = _similarity(g_clean, p.get("description", ""))
            if sim > best_sim:
                best_sim = sim
                best_idx = idx
        if best_idx >= 0 and best_sim >= threshold:
            used_pred_d.add(best_idx)
            dec_matches.append(
                {
                    "ground_truth": g_clean,
                    "predicted": pred_decisions[best_idx].get("description", ""),
                    "similarity": best_sim,
                }
            )
        else:
            dec_missed.append(g_clean)

    dec_fp_items = [
        p.get("description", "")
        for idx, p in enumerate(pred_decisions)
        if idx not in used_pred_d
    ]
    decision_metrics = _prf(len(dec_matches), len(dec_fp_items), len(dec_missed))
    decision_metrics["matches"] = dec_matches
    decision_metrics["false_positive_items"] = dec_fp_items
    decision_metrics["false_negative_items"] = dec_missed

    # --- Action items matching + owner & deadline accuracy ---
    used_pred_a: set[int] = set()
    act_matches = []
    act_missed = []
    owner_correct = 0
    deadline_correct = 0

    for g in gt_actions:
        g_desc = (g.get("description") or "").strip()
        if not g_desc:
            continue
        g_owner = (g.get("owner") or OWNER_MISSING).strip()
        g_dl = (g.get("deadline") or DEADLINE_MISSING).strip()

        best_idx = -1
        best_sim = 0.0
        for idx, p in enumerate(pred_actions):
            if idx in used_pred_a:
                continue
            sim = _similarity(g_desc, p.get("description", ""))
            if sim > best_sim:
                best_sim = sim
                best_idx = idx
        if best_idx >= 0 and best_sim >= threshold:
            used_pred_a.add(best_idx)
            p_item = pred_actions[best_idx]
            ow_ok = _match_owner(g_owner, p_item.get("owner", OWNER_MISSING))
            dl_ok = _match_deadline(g_dl, p_item.get("deadline", DEADLINE_MISSING))
            if ow_ok:
                owner_correct += 1
            if dl_ok:
                deadline_correct += 1
            act_matches.append(
                {
                    "ground_truth": g_desc,
                    "predicted": p_item.get("description", ""),
                    "similarity": best_sim,
                    "gt_owner": g_owner,
                    "pred_owner": p_item.get("owner", OWNER_MISSING),
                    "owner_correct": ow_ok,
                    "gt_deadline": g_dl,
                    "pred_deadline": p_item.get("deadline", DEADLINE_MISSING),
                    "deadline_correct": dl_ok,
                }
            )
        else:
            act_missed.append(
                {"description": g_desc, "owner": g_owner, "deadline": g_dl}
            )

    act_fp_items = [
        {
            "description": p.get("description", ""),
            "owner": p.get("owner", OWNER_MISSING),
            "deadline": p.get("deadline", DEADLINE_MISSING),
        }
        for idx, p in enumerate(pred_actions)
        if idx not in used_pred_a
    ]
    action_metrics = _prf(len(act_matches), len(act_fp_items), len(act_missed))
    action_metrics["matches"] = act_matches
    action_metrics["false_positive_items"] = act_fp_items
    action_metrics["false_negative_items"] = act_missed

    matched_action_count = len(act_matches)
    owner_accuracy = _safe_div(owner_correct, matched_action_count)
    deadline_accuracy = _safe_div(deadline_correct, matched_action_count)

    # --- Overall micro metrics ---
    total_tp = decision_metrics["true_positives"] + action_metrics["true_positives"]
    total_fp = decision_metrics["false_positives"] + action_metrics["false_positives"]
    total_fn = decision_metrics["false_negatives"] + action_metrics["false_negatives"]
    overall_metrics = _prf(total_tp, total_fp, total_fn)

    return {
        "decisions": decision_metrics,
        "action_items": action_metrics,
        "owner_accuracy": {
            "correct": owner_correct,
            "total": matched_action_count,
            "accuracy": owner_accuracy,
        },
        "deadline_accuracy": {
            "correct": deadline_correct,
            "total": matched_action_count,
            "accuracy": deadline_accuracy,
        },
        "overall": overall_metrics,
        "similarity_threshold": threshold,
        "disclaimer": (
            "Metrics depend directly on the quality and granularity of manual ground-truth "
            f"annotations and the token-overlap matching threshold ({threshold:.2f}). "
            "Zero denominators are reported safely as N/A."
        ),
    }
