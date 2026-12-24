"""승인된 멤버 프로필을 data/members.json에 반영한다.

python3 tools/member-edit/apply.py                  # data/member-edit.json의 endpoint에서 읽기 (GitHub Actions)
python3 tools/member-edit/apply.py profile-*.json   # 편집 페이지에서 "파일로 저장"한 파일 반영

같은 제출을 두 번 반영하지 않도록 applied.json에 반영한 내용의 지문을 남긴다.
그래서 반영 뒤에 members.json을 직접 고쳐도 다시 덮어쓰지 않는다.
"""
import hashlib
import json
import re
import sys
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
MEMBERS = ROOT / "data/members.json"
CONFIG = ROOT / "data/member-edit.json"
APPLIED = Path(__file__).with_name("applied.json")
LINKS = ("homepage", "github", "linkedin", "scholar")


def slug(m):  # assets/js/main.js의 memberSlug와 같은 규칙
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", str(m.get("id") or m.get("name") or "").strip().lower()))


def text(v, limit):
    return re.sub(r"[\x00-\x08\x0b-\x1f\x7f]", "", str(v or "").replace("\r\n", "\n")).strip()[:limit]


def line(v, limit):
    return re.sub(r"\s+", " ", text(v, limit))


def web_link(v):
    v = line(v, 300)
    u = urlsplit(v)
    return v if u.scheme in ("http", "https") and "." in (u.hostname or "") and not re.search(r"[\s<>\"']", v) else ""


def email(v):
    v = line(v, 200)
    return v if re.fullmatch(r"[^\s@<>\"']+@[^\s@<>\"']+\.[^\s@<>\"']+", v) else ""


def interest_list(v):
    """"*A; *B; C" -> ([A, B, C], [A, B]). * 표시가 없는 예전 제출("A, B")은 앞의 2개를 목록용으로 쓴다."""
    v = line(v, 200)
    items = [x.strip() for x in (v.split(";") if "*" in v else v.split(","))]
    names = list(dict.fromkeys(x.lstrip("* ") for x in items if x.lstrip("* ")))
    picked = list(dict.fromkeys(x.lstrip("* ") for x in items if x.startswith("*") and x.lstrip("* ")))
    return names, (picked or names)[:2]


def merge(member, p, alumni=False):
    """허용된 항목만 바꾼 새 멤버 정보. 비운 항목은 지운다. 졸업생의 bio(졸업 연도)는 그대로 둔다."""
    edu = [{"desc": line(r.get("desc"), 200), "period": line(r.get("period"), 60)} for r in (p.get("education") or [])[:10] if isinstance(r, dict)]
    edu = [r if r["period"] else {"desc": r["desc"]} for r in edu if r["desc"]]
    names, picked = interest_list(p.get("interests"))
    new = {"bio": "", "interests": names, "cardInterests": picked, "email": email(p.get("email")), "about": text(p.get("about"), 3000)}
    new.update({k: web_link(p.get(k)) for k in LINKS})
    new["education"] = edu
    out = dict(member)
    if alumni:
        for k in ("bio", "interests", "cardInterests"):
            del new[k]
    else:
        out.pop("topic", None)
    for k, v in new.items():
        if v:
            out[k] = v
        else:
            out.pop(k, None)
    return out


def dump(member):
    """members.json의 기존 모양(들여쓰기 4칸, 학력은 한 줄에 하나)대로 쓴다."""
    js = lambda v: json.dumps(v, ensure_ascii=False)
    rows = []
    for k, v in member.items():
        if k == "education":
            items = ",\n".join("        { " + js(r)[1:-1] + " }" for r in v)
            rows.append(f'      "education": [\n{items}\n      ]')
        else:
            rows.append(f"      {js(k)}: {js(v)}")
    return "{\n" + ",\n".join(rows) + "\n    }"


def replace_member(raw, name, new):
    """다른 멤버의 글자는 건드리지 않고 이 멤버 부분만 바꾼다."""
    for m in re.finditer(r"\{", raw):
        try:
            obj, end = json.JSONDecoder().raw_decode(raw, m.start())
        except ValueError:
            continue
        if obj.get("name") == name and "role" in obj:
            return raw[:m.start()] + dump(new) + raw[end:]
    raise LookupError(name)


def load(files):
    if files:
        return [json.loads(Path(f).read_text(encoding="utf-8")) for f in files]
    url = json.loads(CONFIG.read_text(encoding="utf-8")).get("endpoint", "")
    if not url:
        print("endpoint가 비어 있어 할 일이 없습니다.")
        return []
    if not url.startswith("https://script.google.com/macros/s/"):
        sys.exit("endpoint는 https://script.google.com/macros/s/ 로 시작해야 합니다.")
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.load(r)["profiles"]


def main(files):
    raw = MEMBERS.read_bytes().decode("utf-8")
    crlf = "\r\n" in raw
    raw = raw.replace("\r\n", "\n")
    data = json.loads(raw)
    people = {slug(m): m for m in data.get("students", []) + data.get("alumni", [])}
    alumni = {slug(m) for m in data.get("alumni", [])}
    applied = json.loads(APPLIED.read_text(encoding="utf-8")) if APPLIED.exists() else {}
    changed = []
    for item in load(files):
        who, profile = item.get("id"), item.get("profile")
        if who not in people or not isinstance(profile, dict):
            print("건너뜀 (멤버 목록에 없음):", who)
            continue
        mark = hashlib.sha256(json.dumps([item.get("at"), profile], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
        if applied.get(who) == mark:
            continue
        applied[who] = mark
        new = merge(people[who], profile, who in alumni)
        if new != people[who]:
            raw = replace_member(raw, people[who]["name"], new)
        changed.append(people[who]["name"])
    if not changed:
        print("새로 반영할 내용이 없습니다.")
        return
    json.loads(raw)
    MEMBERS.write_bytes((raw.replace("\n", "\r\n") if crlf else raw).encode("utf-8"))
    APPLIED.write_text(json.dumps(applied, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print("반영:", ", ".join(changed))


if __name__ == "__main__":
    main(sys.argv[1:])
