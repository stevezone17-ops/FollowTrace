def summarize(f, g, valid, invalid, duplicates):
    """Calculate single-export set relationships and preserve per-direction dates."""
    mutual = len(f.keys() & g.keys())
    rows = []
    for key in sorted(f.keys() | g.keys()):
        category = (
            "Mutual"
            if key in f and key in g
            else ("Not following back" if key in g else "Followers not followed back")
        )
        user, stamp = f.get(key) or g[key]
        if stamp is None and key in g:
            stamp = g[key][1]
        rows.append(
            {
                "username": user,
                "category": category,
                "timestamp": stamp,
                "follower_timestamp": f[key][1] if key in f else None,
                "following_timestamp": g[key][1] if key in g else None,
                "url": f"https://www.instagram.com/{key}/",
            }
        )
    return {
        "followers": len(f),
        "following": len(g),
        "mutual": mutual,
        "not_following_back": len(g) - mutual,
        "followers_only": len(f) - mutual,
        "reciprocity": round(100 * mutual / len(g), 2) if g else 0,
        "mutual_percentage": round(100 * mutual / len(rows), 2) if rows else 0,
        "valid": valid,
        "invalid": invalid,
        "duplicates": duplicates,
        "accounts": rows,
    }
