#!/usr/bin/env python3
"""Word-by-word pop captions -> work/captions.ass.  ONLY when the user explicitly asks for burned-in captions.
   python3 captions.py [work/words.json] [--size 140] [--y 0.62] [--font "Archivo Black"]

Reference look: one word (two if both are short) at a time, bold heavy sans, WHITE with a thick BLACK outline, original case and
punctuation kept (lowercase like "cars", "mine."), sitting a little below the middle of the frame, small pop-in on each word.
Words come from timing.py (work/words.json) so captions land on the voice. Burn in with:  CAPTIONS=1 bash finish.sh "Title"
Default is NO captions: the user normally adds subtitles later in their editor. Never write .srt / .vtt / subtitle .txt files.
"""
import json, sys, re
a = sys.argv[1:]
def opt(n, d): return a[a.index(n) + 1] if n in a else d
path = next((x for x in a if x.endswith(".json")), "work/words.json")
import subprocess
def pick_font():
    have = subprocess.run(["fc-list", ":", "family"], capture_output=True, text=True).stdout.lower() if __import__("shutil").which("fc-list") else ""
    for f in ["Archivo Black", "Montserrat ExtraBold", "Montserrat", "Arial Black", "Anton", "Inter Display Black", "DejaVu Sans"]:
        if f.lower() in have: return f
    return "Arial Black"
size, ypos, font = int(opt("--size", 140)), float(opt("--y", 0.62)), opt("--font", pick_font())
words = json.load(open(path))
def ts(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f"{h}:{m:02d}:{s:05.2f}"
groups, i = [], 0
while i < len(words):
    w = words[i]; clean = lambda x: re.sub(r"[^\w']", "", x["w"])
    if i + 1 < len(words) and len(clean(w)) <= 3 and len(clean(words[i + 1])) <= 5 and not re.search(r"[.!?]$", w["w"]):
        groups.append((w["w"] + " " + words[i + 1]["w"], w["s"], words[i + 1]["e"])); i += 2
    else: groups.append((w["w"], w["s"], w["e"])); i += 1
out = [f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Pop,{font},{size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,11,3,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"""]
for k, (txt, s, e) in enumerate(groups):
    e = max(e, s + 0.18)
    if k + 1 < len(groups): e = min(e, groups[k + 1][1]) if groups[k + 1][1] > s else e   # no overlap
    t = txt.replace("{", "").replace("}", "")
    out.append(f"Dialogue: 0,{ts(s)},{ts(e)},Pop,,0,0,0,,{{\\pos(540,{int(1920 * ypos)})\\fscx70\\fscy70\\t(0,200,\\fscx100\\fscy100)}}{t}")
open("work/captions.ass", "w").write("\n".join(out) + "\n"); print("work/captions.ass", len(groups), "caption groups")
