# Evidence, timing, and review

Read when acquiring a reference, importing vocal timing, preparing a render,
or diagnosing a technically valid but unsatisfying result.

## Use available tools honestly

Use an installed video-evidence tool to obtain timestamped representative frames
and dense windows when available. In the source workspace this is Video Analyzer.
Its classical pass supplies media/frame evidence; it did not perform speech
recognition in the reference study. Check actual capabilities before promising OCR,
transcripts, stems, instrument labels, chords, or note transcription.

Use existing audio-analysis tools for timing and signal evidence. Import lyrics and
alignment from a suitable external speech/lyrics tool or user annotations. This
skill does not add an ASR subsystem to an audio analyzer.

Keep source identity, time origin, selected streams and transformations attached
to derived material. MP3 encoder delay and timestamp offsets can matter. Preserve
original files and reuse cached analysis for unchanged source bytes. Do not treat
an automatic caption, a filename, or a model's genre suggestion as ground truth.

## Reference-study procedure

1. Establish the reference version and full structural coverage. Inventory its
   major changes, recurring motifs, quiet passages and returns. Shot-detector
   intervals may describe graphic changes rather than authored scenes.
2. Select windows because they answer a question: how a transformation connects
   ideas, how a word becomes an action, how the camera hands attention over, or how
   independent musical layers coexist. Include before and after, not just the peak.
3. Inspect chronological frame sequences at a spacing appropriate to the motion.
   Around very fast actions, use delivery-frame-rate inspection. Coarser sheets
   are useful for structure but cannot establish exact impact timing.
4. Cross-check the mechanism against source code when the user provides it.
   Separate observed behavior, code intent, interpretation and revision differences.
5. Save timestamped observations, paths/IDs, extraction spacing and coverage gaps.
   Record transferable principles and explain why they work. Do not reproduce the
   entire copyrighted lyric or import the reference's music into a new project.

Do not silently download large models or upload user media to resolve uncertainty.
Use available authorized capabilities first. Code licensing and music/artwork rights
are separate questions. Read-only source study does not require running an upstream
renderer or its services.

## Two separate reviews

### Creative review

Inspect the complete requested excerpt in chronological motion. With playback
available, audition it with the video. Identify the main perceptual event at each
important cue and whether it lands convincingly. Review story progression, semantic
fit, rhythm, hierarchy, legibility, pose contrast, drawing quality and continuity.

Frame strips diagnose mechanics but do not replace audiovisual review. If sound
cannot be heard in the agent runtime, report that limitation accurately. Waveform
correlation confirms audio alignment; it cannot prove groove, emotional fit or
the quality of the visual interpretation.

Use a written verdict such as `demonstrated / weak / not verified`, with a concrete
observation. Avoid invented objective creativity scores. If a representative proof
is weak, revise its identified cause before scaling it to a whole song.

### Technical review

- Verify the requested source interval, complete staged-audio coverage and final
  stream/container durations. Inspect every meaningful time block for drops or
  unexpected silence against the corresponding source, not only the opening.
- Compare decoded final audio with the staged reference when synchronization is
  critical. Timestamp metadata alone can conceal encoder or mux lag. Respect
  deliberately quiet source passages; silence is not always a defect.
- Inspect every major handoff at delivery frame rate, including enough context on
  both sides to see preparation and settling. In the source editor, the local
  minimum is ±0.2 s. Check recurring subjects for unintended jumps and type for
  occlusion or brief unreadable exposure.
- Probe final format, frame rate, pixel/color encoding and audio streams; decode
  the whole file. Use the project's required lint/build checks for changed code.
- Keep final versions distinct. Reuse a minimal media bundle, account for temporary
  render files, and stop only processes owned by the current task.

For FFmpeg range-based frame extraction, preserve native frame ordering with
appropriate passthrough behavior; validate a strip against an exact single-frame
decode if seeking could duplicate a frame. Label the time domain and frame rate.

## Learn from feedback without overfitting

Record the example, the observed response, the hypothesized reason, and the scope
of the resulting lesson. A positive comment may support semantic action or pacing;
it does not lock the prop or establish a universal aesthetic rule. Explicit user
constraints take priority over a reference or a previous local convention.

A new skill is improved guidance, not a trained model or proof that all agents will
produce excellent work. Validate its structure, run any bundled scripts, and use
realistic cases to check decisions. Preserve unresolved limitations and use the
next actual production task to test whether the guidance improves the result.
