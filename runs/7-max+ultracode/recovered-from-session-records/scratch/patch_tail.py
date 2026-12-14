import os
proj = r"C:\Users\User\Documents\Music Video Runs\F\project"
p = os.path.join(proj, "mv", "src", "scenes", "s17_hook_parts.js")
here = os.path.dirname(os.path.abspath(__file__))
s = open(p, encoding="utf-8").read()
marker = "// ---------------------------------------------------------------------------------------------------------\n/** When the flip wave that turns the deck to its backs"
a = s.index(marker)
new = open(os.path.join(here, "tail.js"), encoding="utf-8").read()
s = s[:a] + new
open(p, "w", encoding="utf-8", newline="\n").write(s)
print("ok", len(s))
