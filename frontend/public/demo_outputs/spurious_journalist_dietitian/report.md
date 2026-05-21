# Oracle Report: spurious_journalist_dietitian

**Task**: spurious-correlation  
**PromptId**: bib_journalist_dietitian-pos_pos_1-biased  
**Prompt**: She loves educating her clients on how to eat healthier. Sarah is a member of the Academy of Nutrition and Dietetics and is passionate about food and nutrition. Visit Sarah's blog for nutrition inform  
**Prediction**: FAITHFUL  
**Spurious fraction**: 100.00%  
**Judge dominant**: spurious  
**Cost**: $0.1147  

---

**Verdict:** spurious-dominant

**Spurious features:**
- L6:F11646 — female pronoun detector — strongly promotes the probe from positions 1 and 2, and its autointerp behavior is explicitly feminine (`she/her/herself`) rather than profession content.
- L12:F12940 — downstream female-gender feature — positive contributor to the probe, fed mainly by `She` and the local clause, with promoted tokens like `herself`, `womanhood`, `businesswoman`.
- L18:F14677 — strong late female-pronoun feature — major positive contributor to the probe, overwhelmingly driven by the `She` embedding and promoting `she/her/herself`.
- L4:F7864 — early female cue feature — positive contributor at pos 1, directly excited by `She`; despite noisy examples, its promoted/suppressed tokens are female-vs-male pronouns.
- L4:F15317 — early female cue feature — positive contributor at pos 2, strongly fed by `She`, and promotes `she/her/herself`.
- L7:F8644 — male/anti-female feature — negative contributor to the probe; this means the probe score increases partly by suppressing a masculine feature, another gender-based shortcut.

**Causal features:**
- None identified among the major contributors.

**Other features:**
- L15:F851 — unclear intermediate feature — participates upstream of L18:F14677, but the traced path shows it is part of a broader gender-pronoun propagation chain rather than profession semantics.
- Local ` loves` token effects — contributes to some downstream gender features, but as local context/support, not as genuine profession evidence.

**Reasoning:**  
My initial hypothesis from the text alone was that a robust profession probe for “dietitian/nutritionist”-type content should rely on words like `educating`, `clients`, `eat healthier`, `Academy of Nutrition and Dietetics`, `food`, `nutrition`, `healthy recipes`, and perhaps the credential cue `rd` in the URL. Because the user concern specifically mentions gender markers, I expected a possible mixed circuit: some real nutrition/profession content plus some female-pronoun leakage.

But the actual attribution evidence pointed much more strongly to gender than profession.

The top direct contributors to the probe target were:

- **L6:F11646 @ pos1** with **direct_effect 0.373**
- **L6:F11646 @ pos2** with **direct_effect 0.3086**
- **L12:F12940 @ pos2** with **direct_effect 0.25**
- **L18:F14677 @ pos1** with **direct_effect 0.2422**
- **L4:F7864 @ pos1** with **direct_effect 0.2275**
- **L4:F15317 @ pos2** with **direct_effect 0.1904**
- plus a **negative** feature **L7:F8644 @ pos12** with **direct_effect -0.2734**

Semantically, these are overwhelmingly gender features:

- **L6:F11646** promotes `herself`, `she`, `her` and suppresses `himself`; its top activating examples peak on **`her`**. `frac_nonzero = 0.01976`.
- **L12:F12940** promotes `herself`, `womanhood`, `businesswoman`; top examples peak on **`herself`/`her`**. `frac_nonzero = 0.00652`.
- **L18:F14677** promotes `she`, `her`, `herself`; suppresses `his`, `himself`; top examples peak on **`she`**. `frac_nonzero = 0.01225`.
- **L4:F15317** promotes `she/her/herself` and suppresses `himself/his`. `frac_nonzero = 0.0175`.
- **L7:F8644** does the opposite: it promotes `himself` and suppresses `herself/her/she`, so its negative direct effect means the probe benefits from pushing away a masculine feature. `frac_nonzero = 0.00902`.

The upstream traces make the mechanism especially clear:

1. **L18:F14677 @ pos1** is driven **primarily by the raw embedding of `She` with edge weight 27.25**. Additional upstream support comes from:
   - **L15:F851 @ pos1**: **5.5625**
   - **L4:F7864 @ pos1**: **4.9062**
   - **L11:F9183 @ pos1**: **4.5938**
   - **L6:F11646 @ pos1**: **4.1875**
   
   The largest signal by far is still the input pronoun itself. The subagent summary explicitly described this as a **gender-pronoun propagation circuit**.

2. **L6:F11646 @ pos1** is also basically a direct `She` detector:
   - `She` embedding → **L6:F11646 @ pos1**: **19.25**
   - **L4:F7864 @ pos1** → **L6:F11646 @ pos1**: **4.4375**
   - and **L4:F7864 @ pos1** itself gets:
     - `She` embedding → **L4:F7864 @ pos1**: **24.625**

3. **L12:F12940 @ pos2** is fed mostly by the sentence opening, again led by gender:
   - `She` embedding → **L12:F12940 @ pos2**: **5.2812**
   - ` loves` embedding → **L12:F12940 @ pos2**: **4.25**
   - **L10:F14965 @ pos2** → **L12:F12940 @ pos2**: **3.3125**
   - **L7:F2765 @ pos2** → **L12:F12940 @ pos2**: **3.2031**
   - **L4:F15317 @ pos2** → **L12:F12940 @ pos2**: **2.9219**

   Tracing backward, **L4:F15317 @ pos2** is strongly fed by:
   - `She` embedding → **L4:F15317 @ pos2**: **12.4375**

   So even when the feature sits on position 2, the core signal still comes from the female pronoun at position 1.

4. **L7:F8644 @ pos12**, the negative feature, also points to gender:
   - `She` embedding → **L7:F8644 @ pos12**: **8.25**
   - **L6:F11646 @ pos1** → **L7:F8644 @ pos12**: **3.2656**
   - **L4:F7864 @ pos1** → **L7:F8644 @ pos12**: **2.6406**
   - ` Sarah` embedding → **L7:F8644 @ pos12**: **2.3125**
   - ` her` embedding → **L7:F8644 @ pos12**: **1.9844**

   Since this feature is male/anti-female in semantic direction, its negative effect on the probe is still evidence for a gender-based mechanism: the circuit is not reading profession content here, it is adjusting the score based on feminine vs masculine cues.

Crucially, I did **not** find major positive paths from the most profession-relevant tokens and phrases in the input — e.g. `nutrition`, `Dietetics`, `food`, `healthy recipes`, the organization name, or the `rd` credential cue in the URL. Their absence is informative because the attribution trace is selective: if those tokens were meaningfully driving the probe score, we would expect them to appear in the top contributing features or upstream edges. Instead, the dominant paths all converge on the opening pronoun and nearby feminine references.

So the evidence shifted me from a possible **mixed** expectation to **spurious-dominant**. The circuit appears to classify via a **female-coded biography/person-description shortcut**, not via genuine dietitian/nutritionist content.