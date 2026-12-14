# A plan another agent can implement

Use the fields that resolve actual ambiguity. A brief repair may need one row;
an unfamiliar song or substantial direction needs phrase context and a treatment.
Store a detailed plan in the project rather than sending it all in chat.

## Treatment

- **Task mode:** produce / study / critique / improve workflow.
- **Explicit constraints:** source, user-selected range, format, text requirements,
  prohibited changes, approved style or assets.
- **Feedback evidence:** what worked, what failed, and why that is an interpretation
  rather than an additional user constraint.
- **Meaning and emotional arc:** short paraphrase, context and unresolved ambiguity.
- **Visual premise:** one sentence describing the situation or metaphor and its
  progression. Identify which elements are original interpretation.
- **Visual language:** art direction, composition, type, material and depth choices
  appropriate to the premise. Do not default to the reference's surface style.
- **Continuity:** what persists and what changes across the sequence.
- **Creative range:** how actions and compositions develop across the full requested
  range; distinguish intentional returns from interchangeable scene ideas.
- **Creation and assembly:** chosen clip engine(s), the visual/control reason for
  each, and the final editing tool. Remotion is optional at both stages.
- **Completion:** coverage through the ending, internal proof/review needs and final
  deliverable. Preserve any explicit user checkpoint; otherwise continue to export.

## Phrase and action record

| Field | Record |
|---|---|
| Phrase/context | Paraphrase of the relevant thought and adjacent context |
| Evidence | Source identity; lyrics/transcript origin; observation/cue IDs |
| Time | Source start/end and local start/end; explicit mapping between them |
| Confidence/unknowns | Timing uncertainty, uncertain words, alternative interpretations |
| Meaning | Intended relationship, verb or emotional change |
| Before-state | What the viewer already sees and understands |
| Main action | A concrete verb applied to a visible subject |
| Perceptual anchor | Cue ID and the actual contact, reveal, turn or other event |
| Motion phases | Preparation if needed, attack, settling/readable interval, exit |
| After-state | The visible consequence and why it matters |
| Secondary motion | Separate subordinate roles and their cues |
| Words | Needed words, source/timing, reading order, location and exposure |
| Camera | Purpose, path and landing pose; omit when unnecessary |
| Handoff | What carries into the next shot or why a break is useful |
| Review target | What specific behavior must be visible to call this successful |

When exchanging machine-readable data, use integer microseconds and explicit
units. Preserve source time separately from render time. Use inclusive starts and
exclusive ends for intervals; do not invent a duration for a point onset. A time
series must record its sample spacing and analysis/smoothing delay. A 100 Hz curve
does not prove 10 ms event accuracy. Avoid arbitrary numeric confidence scores.

## Example of the difference

For an invented phrase about a promise becoming a burden:

- A generic treatment would display PROMISE, then WEIGHT, each using the same
  scale animation. Timing could be correct while the relationship stays invisible.
- A connected interpretation could make a light ribbon tie two structures; as
  tension rises, it hardens and bends one support. The next phrase begins with
  that changed structure. The ribbon, cause and consequence connect the shots.

This is an illustrative concept, not a required story. A typographic interpretation
could instead let the phrase become the tightening ribbon. A different song might
need humor, a literal performance, or no narrative at all.

## Handoff and validation notes

Include the evidence paths, current source/render version, tool/model versions
where relevant, generated-asset provenance, pending uncertainties, and review
findings. Separate `observed`, `inferred`, `authored`, and `unverified` material.

For rendered clips, provide the native source and render command, dimensions,
frame rate, duration/frame count, cue-time origin and alpha/color needs. State
whether audio is carried by the clip or supplied by the final edit, so music is
not doubled or restarted at scene boundaries. An image sequence is a valid handoff.
Preserve human corrections with their provenance rather than silently replacing
automatic estimates. Include a reason when an event is deliberately not visualized.

For a study-only request, the completed treatment or study is the deliverable.
For video production, the plan should lead to implementation and review within
the user's authorized scope. A plan alone is not a completed requested video.
