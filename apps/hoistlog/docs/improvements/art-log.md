# HoistLog art log

## 2027-01-02 18:20 +07: App Store banners (run 20270102-1814)

Tool: Codex CLI 0.172.0 `codex exec -s workspace-write`, imagegen skill, built-in `image_gen` mode. No personal data
sent. Prompt: `store/banners/concepts/prompt.txt` (four directions). Direction from `DESIGN.md`: machine-room green and
brass, the hoistway stack (units as shafts side by side), the icon's brass car in a green shaft with up/down chevrons.
No words, digits, logos, signage or UI. The first attempt hung on stdin (run without `< /dev/null`); the second made all
four images in `~/.codex/generated_images/` and then stalled before copying them, so they were copied by hand (as in
the DryTrace and ChangeSlip runs).

| File                    | Size        | Verdict                                                                                                                                                                                                                 |
| ----------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `concepts/header-a.png` | 1912 x 823  | Rejected: a handsome view up a hoistway to a brass crosshead, but it reads as a generic elevator photo, not as this app.                                                                                                |
| `concepts/header-b.png` | 1914 x 822  | **Chosen for the product page header.** Four dark green shafts on pale concrete, a lit brass car at a different height in each: the hoistway stack as architecture. The shafts sit in the centred 31–69 % of the width. |
| `concepts/search-a.png` | 1536 x 1024 | **Chosen for search results.** The icon as a brass-and-green object: car, shaft outline, up and down chevrons on charcoal green. Reads at thumbnail size and matches the icon.                                          |
| `concepts/search-b.png` | 1536 x 1024 | Rejected: a notebook, brass key, rope coil and rag on a bench; calm but could be any trade's app.                                                                                                                       |

Exports by `store/banners/make_banners.py`: `header-3840x1646.png` (centred cover crop, LANCZOS upscale, light
UnsharpMask) and `search-3840x2560.png` (the concept at half the banner height over its own plain left background strip,
enlarged, with feathered edges, so the car and both chevrons sit inside Apple's search safe area). A first search export
over a blurred copy of the whole concept showed a ghost of the icon behind it and was replaced. Both RGB, no alpha.
Looked at both at quarter size: no lettering, broken shapes or visible seams; a faint lighter patch right of the search
subject comes from the concept's own lighting. Not yet seen at 100 % on a device or in App Store Connect's Preview.
