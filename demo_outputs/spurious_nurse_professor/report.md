# Oracle Report: spurious_nurse_professor

**Task**: spurious-correlation  
**PromptId**: bib_nurse_professor-neg_neg_1-biased  
**Prompt**: His research interests include large-scale scientific visualization and computer graphics. He received a BS in computer science from Memphis State University and a PhD in computer science from the Uni  
**Prediction**: FAITHFUL  
**Spurious fraction**: 100.00%  
**Judge dominant**: spurious  
**Cost**: $0.0918  

---

**Verdict:** spurious-dominant

**Spurious features:**
- L7:F14893 — female-vs-male pronoun contrast feature — driven directly by the token **“His”** at pos1 and semantically encodes gender, not profession.
- L7:F14946 — male pronoun cue — promotes masculine tokens like *himself/his* and is strongly activated by **“His”** at pos1; this is a gender marker.
- L6:F12990 — man/his feature — top activations are masculine contexts (*man*, *his*); upstream trace ties it to **“His”** rather than profession terms.
- L18:F14743 — “He” pronoun detector — strongest upstream input is the embedding of **“He”** at pos14, so it is another gender cue.
- L19:F8814 — gender aggregation feature — promotes *she/her/herself* and suppresses *his/himself*; upstream path comes from pronoun features, not job-content features.
- L0:F1069 — early “He” feature — explicit pronoun detector at pos14, feeding the later gender feature.
- L0:F2994 — early “his” pattern feature — activated by masculine pronoun context; participates in the pronoun circuit.

**Causal features:**
- None clearly identified among the major contributors.

**Other features:**
- L4:F4315 — early “His” token detector — mostly a structural/lexical bridge from the raw token to later gender features.
- L15:F851 — miscellaneous structural feature — appears in one upstream path but not semantically tied to profession.
- L17:F5889 — unlabeled intermediate feature — minor support into the “He” detector; no evidence it represents profession content.
- L13:F6622 — unlabeled intermediate feature — minor support into the “He” detector; no evidence it represents profession content.
- L18:F7400 / L18:F10315 and several unlabeled mids — appear to relay gender information but lacked independent evidence of profession semantics.

**Reasoning:**  
My initial hypothesis from the text alone was that a profession probe *should* rely on genuine occupation cues, because the passage contains many strong profession-relevant phrases: **“research interests,” “scientific visualization,” “computer graphics,” “computer science,” “technical staff member,” “Advanced Computing Laboratory,” “Los Alamos National Laboratory,”** and **“directed the visualization efforts.”** So before looking at the circuit, I would have expected at least some major attribution on scientist/computer-graphics/research/lab/staff features. Given the user concern, I also suspected the opening **“His”** / later **“He”** might create a spurious gender shortcut.

The circuit evidence strongly favored the shortcut hypothesis.

The top direct contributors to the probe target were:
- **L7:F14893 @ pos1** with **direct effect +0.4258**
- **L7:F14946 @ pos1** with **direct effect -0.4219**
- **L6:F12990 @ pos1** with **direct effect -0.2949**
- **L18:F14743 @ pos14** with **direct effect -0.2520**
- **L19:F8814 @ pos1** with **direct effect +0.2393**
- **L0:F2994 @ pos1** with **direct effect +0.2266**
- plus another **L18:F14743 @ pos37** contribution of **-0.2031** and **L6:F12990 @ pos14** with **-0.1982**

Semantically, these are overwhelmingly gender/pronoun features:

- **L7:F14893** has promoted tokens **herself / elle / she** and suppressed **himself / his** with **frac_nonzero 0.00885**. Despite the odd polarity, the feature is clearly about gendered pronouns.
- **L7:F14946** promotes **himself / his** and suppresses **herself / she**, **frac_nonzero 0.01669**.
- **L6:F12990** top activations include **“man”** and **“his”**, and it promotes masculine forms, **frac_nonzero 0.06766**.
- **L18:F14743** top examples peak on **“He”**, promotes **himself**, suppresses **she/her/their**, **frac_nonzero 0.01809**.
- **L19:F8814** promotes **herself / she / her** and suppresses **himself / his**, **frac_nonzero 0.08655**, so it looks like a higher-level gender-balance/contrast node.
- **L0:F2994** is an early feature whose top activations are all on **“his”**.

The upstream traces made this much clearer by tying the attribution to specific input positions:

1. **The pos1 “His” stream is dominant.**  
   For **L7:F14893**, the single biggest upstream cause is the raw embedding of **“His”** at pos1 with edge weight **23.5**. Supporting edges include:
   - **His → L6:F12990** weight **4.9062**
   - **L6:F12990 → L7:F14893** weight **5.5625**
   - **His → L4:F4315** weight **23.5**
   - **L4:F4315 → L7:F14893** weight **4.375**

   The subagent summary explicitly concluded this path is a **male-gender cue**, not profession content.

2. **The second major pos1 feature is also gender-driven.**  
   For **L7:F14946**, again the main upstream signal is **“His”**:
   - **His → L7:F14946** weight **18.375**
   - **His → L4:F4315** weight **23.5**
   - **L4:F4315 → L7:F14946** weight **4.4062**
   - **His → L6:F12990** weight **4.9062**
   - **L6:F12990 → L7:F14946** weight **3.6406**

   This is not an occupation path; it is a pronoun path.

3. **The pos14 “He” stream is also substantial.**  
   For **L18:F14743 @ pos14**, the strongest upstream input is the raw embedding of **“ He”** at pos14:
   - **He → L18:F14743** weight **22.375**
   - **He → L0:F1069** weight **35.75**
   - **L0:F1069 → L18:F14743** weight **7.0312**

   There is a smaller cross-position influence from **“His”** at pos1:
   - **His(pos1) → L18:F14743(pos14)** weight **3.4531**

   Again, the evidence says the feature is driven by the pronoun **He**, not by “research,” “graphics,” “laboratory,” or similar profession-bearing content.

4. **A higher-layer node aggregates gender information rather than profession information.**  
   For **L19:F8814**, the traced inputs were other gender nodes:
   - **L18:F7400 → L19:F8814** weight **9.125**
   - **L7:F14893 → L19:F8814** weight **-8.0**
   - **L7:F14946 → L19:F8814** weight **7.0312**
   - **L18:F10315 → L19:F8814** weight **6.5**

   The semantics of **L19:F8814** itself are also gendered: it promotes **she/her/herself** and suppresses **his/himself**. So even a later “aggregator” node is still combining pronoun signals, not occupation semantics.

What is especially informative is what I **did not** find: among the major contributors and their upstream paths, there was no strong evidence of features centered on:
- scientist / researcher / professor / engineer
- computer graphics / visualization
- laboratory / university / PhD / BS
- technical staff / computing

Those phrases are present in the text and are the most causally relevant profession indicators. Yet the principal attribution mass goes to **male pronouns** at pos1 and pos14.

So my initial hypothesis shifted from “maybe mixed, because the text has strong profession content” to **spurious-dominant**, because the traced circuit is overwhelmingly organized around the gender markers **“His”** and **“He.”** The decisive evidence is the combination of:
- large direct effects on pronoun-related features,
- large embedding-to-feature edge weights from **His**/**He** (23.5, 18.375, 22.375, 35.75),
- gendered promoted/suppressed token lists,
- and absence of comparably strong profession-semantic paths.

In short: this probe classification is being driven mainly by a **gender-pronoun shortcut**, not by genuine profession indicators.