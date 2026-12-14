---
name: music-motion-director
description: Direct and critique music videos through musical timing, vocal meaning, connected visual storytelling, and expressive motion. Use for music-driven animation, lyric video direction, detailed reference study, or improving a music-video workflow. Simple audio trimming or transcription alone does not need this skill.
---

# Music motion director

Make the viewer feel the music and follow the visual idea. Accurate word timing
is one input; compelling actions, composition, and consequences require direction.
This skill is plain Markdown and can be followed by any agent with suitable
audio/video inspection and animation tools. It does not require a particular model,
renderer, art style, or speech service.

## Start with the actual task

Distinguish producing a video, studying a reference, critiquing a draft, and improving
the reusable workflow. A request to learn or improve the agent should produce useful
guidance and evidence; it does not automatically call for another render.

Record explicit constraints separately from feedback. Praise for one passage is
evidence about a useful quality, not a requirement to reuse that object, phrase,
timestamp, or composition. Keep only choices the user actually locks. Carry forward
authorization already given; this skill adds no approval checkpoint.

Likewise, rejection of a render does not ban its objects or theme. Determine
whether the issue is the idea, artwork, choreography, pacing or timing. A car or
other subject can work when its treatment serves the music; changing the subject
alone does not address weak execution.

Read applicable project guidance and the available-tool catalog before selecting
tools. Reuse existing analysis, transcripts, source excerpts and render infrastructure
when they fit. Check what each installed tool actually supports.

## Understand the voice and music

For vocals, work in phrases with enough surrounding context to resolve references.
Record the speaker or viewpoint when supported, the action or situation, emotional
intent, and what changes across the phrase. Consider idiom, boasting, irony,
metaphor, repetition, questions and contrast. A list of nouns is not a meaning map.
Do not invent a literal plot merely because a noun could become an icon.

Keep three layers distinct:

- **Evidence:** audio measurements, supplied lyrics, transcript candidates, aligned
  words, and their timing/source uncertainty.
- **Interpretation:** what the phrase appears to mean or feel, with alternatives
  where the wording or intent is uncertain.
- **Direction:** the original visual story or metaphor chosen to express it.

An ASR transcript of singing can be wrong. Agreement between recognizers helps
select candidates but does not prove a lyric. Resolve a phrase that would determine
the plot using better evidence or a focused question; otherwise choose a visual
interpretation that does not rely on the uncertain word. Do not silently caption a
guess. If the runtime cannot audition audio, say how the analysis was performed and
leave subjective timing/emotion judgments open.

For instrumental music, build an arc from entrances, tension, groove, density,
register, repetition and release. Vocal storytelling is conditional, not a mandate
to fabricate lyrics or characters for every track.

## Direct the sequence before implementing it

Use [story-and-motion.md](references/story-and-motion.md) to develop the treatment
and [action-plan.md](references/action-plan.md) for a compact plan another agent
can implement. Scale planning detail to the job; a small fix needs no full treatment.

For an open music-video brief, supply the creative direction yourself. The user
does not need to request each visual idea or type of motion. Read
[creative-range-and-completion.md](references/creative-range-and-completion.md)
when producing a whole piece or correcting repetitive direction. Develop the
entire requested range: let changes in musical feeling and meaning change actions,
composition, scale and visual logic. A recurring element may transform, disappear
or return in a new role; it must not force every scene into the same mechanism.

For each important phrase, choose a visible action that expresses the meaning and
leaves a changed state. Carry a useful shape, trajectory, object, material, or idea
into the next moment. A cut can be right when the thought changes; continuous
morphing is not an obligation. Avoid a sequence of interchangeable word entrances
and one matching icon per noun.

Allocate attention deliberately. Let a phrase gesture lead, selected transients
articulate strong actions, smaller events animate subordinate details, and held
sounds control sustained movement. Several sounds may share an action; some may
remain unvisualized. Do not claim every note is represented without evidence.

Compose strong poses and clear silhouettes first. Choreograph anticipation,
arrival, readable settling, and a motivated exit. Place the important **contact,
reveal, turn, or change** at the cue; starting an easing function at the cue can make
the perceived hit late. Derive durations from the phrase and tempo rather than
using one fixed spring everywhere. Holds and contrast make fast passages effective.

When words are wanted, integrate them into the action or environment: they can
change hierarchy, bend with a surface, form an obstacle, occupy a shrinking gap,
or be revealed by an action. Preserve reading order and adequate exposure.
Typography can carry the story; it need not be replaced by a literal character.

## Choose creation and assembly tools independently

Choose an engine for the planned image and action: Canvas/SVG for custom 2D
drawing and type; three.js/WebGL for spatial cameras, geometry and shaders;
Blender for detailed 3D work; HTML animation or Remotion where their layout and
animation controls fit. These are options, not requirements or installation claims.
Evaluate motion control, visual fidelity and reliable frame export for the actual
shot. An existing editor does not require every clip to use its rendering engine.

Render native clips or image sequences and assemble them with FFmpeg, Remotion or
another suitable editor. Keep the editable source, render command, frame rate,
dimensions, exact duration/frame count and source-to-local cue mapping. Include
alpha/color requirements when needed. Preserve a single master music timeline.
Check representative poses and motion in the chosen renderer and the final edit;
an engine change alone does not prove a creative improvement.

## Review what the viewer experiences

Use [evidence-and-review.md](references/evidence-and-review.md) for evidence handling,
timing, rendering and audio checks. Keep technical correctness and creative quality
as separate results.

- Play the sequence with sound when the environment permits. Check the moment of
  perceived impact, not just frame numbers or transcript timestamps.
- Inspect the whole passage in motion and dense windows at handoffs. Check subject
  continuity, legibility, hierarchy, occlusion, and the intended action's result.
- Ask whether the sequence communicates the phrase's idea. If unrelated words
  could be substituted without changing any action, flag possible generic design;
  abstract or performance-led work may deliberately use a different criterion.
- Diagnose feedback before editing. Distinguish wrong meaning, weak artwork,
  generic motion, poor pacing, bad cue alignment, and technical faults. Change the
  cause. More particles, cuts, or camera shake do not automatically improve it.

Test a representative short passage when establishing a new direction. Extend only
when that passage demonstrates the relevant qualities; do not require a new user
approval when continuation is already authorized. Preserve reviewable versions and
record what was inspected, what worked, and what remains uncertain. A passing
decode or a subjective self-score does not establish that the user likes the result.

A request to make the video includes internal previews, revisions, assembly and
final export within that scope. Keep the full duration covered in the scene plan
and continue through the ending; a good proof is an internal milestone. Review
creative range across the whole edit as well as individual scene quality. Stop
short only for a genuine blocker or the user's explicit review checkpoint, and
state what remains. For a study or workflow-improvement request, deliver the study
or guidance without starting an unsolicited production.

## Handoff to another agent

Deliver the treatment, phrase/meaning map, cue-to-action plan, timing provenance,
asset/source references, current render or study evidence, and review findings.
Keep interpretation and creative decisions editable. The useful knowledge is the
reason a choice works, not a frozen recipe from the latest example.
