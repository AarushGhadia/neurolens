# NeuroLens study guide

This guide is for Aarush, to read before talking about NeuroLens in an application, an interview or a poster session. It explains every idea in the project in plain words. It answers the questions in SRS §13, explains each pre-registered rule, and lists questions a reviewer may ask, with honest answers.

The best way to use it: open https://aarushghadia.com/neurolens/ next to this page and try each thing as you read about it.

---

## Part 1. The big picture in five sentences

1. An MRI scanner makes a 3D picture of the inside of the body, and real scanners never make a perfect picture: there is always some noise, some blur and some uneven brightness.
2. BrainWeb, from McGill University's brain imaging centre, is a simulator. It starts from a digital brain where the true tissue type of every voxel is known, and makes realistic MRI images of it with exactly the imperfections you ask for.
3. Because the truth is known, you can measure exactly how much each imperfection hurts the image: something you can never do with a real patient's scan.
4. NeuroLens takes one clean simulated scan, the **Baseline Scan**, and compares it with scans that are worse in exactly one way: more noise, thicker slices, or uneven brightness. It measures the damage with two numbers, CNR and NRMSE.
5. The rules for measuring were written down and committed to git before any real data was analysed, so the results could not be tuned to look good.

---

## Part 2. The SRS §13 questions

### What is a voxel, and how is it different from a pixel?

A pixel is a tiny flat square in a 2D picture: it has a width and a height. A **voxel** is a tiny 3D box: it has width, height and depth. An MRI volume is a 3D grid of voxels, like a stack of photos where every photo is one slice.

In NeuroLens's Baseline Scan each voxel is a 1 mm cube, and the grid is 181 × 217 × 181 voxels. The scanner records one brightness number per voxel, which is an average of everything inside that box. If the box holds half gray matter and half white matter, its brightness is somewhere in between. That mixing is called the **partial-volume effect**, and it becomes important for thick slices.

*Try it:* in Explore Brain, move the Axial slider. Each step moves exactly one voxel (1 mm) up or down. The "intensity" reading at the top shows the number stored in the voxel under the crosshair.

### How do T1 and T2 images differ in contrast?

"T1" and "T2" are two different ways of timing the scanner's radio pulses. Each tissue responds differently to each timing, so the same brain looks different.

- **T1-weighted:** white matter is brightest, gray matter is gray, and fluid (cerebrospinal fluid, CSF) is dark. It shows anatomy clearly, so NeuroLens makes all its measurements on T1.
- **T2-weighted:** roughly the reverse. Fluid is brightest, and white matter is darker than gray matter. Fluid-filled spaces such as the ventricles stand out.
- **PD (proton density):** shows how much water each tissue holds. The contrast between tissues is lower.

*Try it:* switch the Weighting between T1, T2 and PD in Explore Brain and watch the ventricles (the fluid spaces in the middle) go from dark to bright.

### Why are thickness and noise tested independently?

If you changed two things at once and the picture got worse, you couldn't tell which change caused it. So every Comparison Scan differs from the Baseline Scan in **exactly one** setting: only noise, or only slice thickness, or only non-uniformity. This is the same idea as a controlled experiment in a science class: change one variable and keep the rest fixed.

### Why must reference images and tissue masks be spatially aligned?

CNR asks: "how bright is gray matter, compared with white matter?" To answer, the program uses BrainWeb's Tissue Map to find which voxels are gray matter. If the map were shifted even a few millimetres against the Scan, some "gray matter" voxels would really be white matter or fluid. The number would come out wrong, with no visible sign that anything went wrong.

That is why NeuroLens checks that the grid size, voxel spacing and position match exactly before it uses or draws a Tissue Map, and why it refuses to draw a map that doesn't line up.

### Why can CNR change while the reference tissue volumes remain constant?

The tissue volumes (gray matter about 899 mL, white matter about 663 mL, CSF about 371 mL) come from BrainWeb's **anatomical model**, the digital brain itself. Noise, slice thickness and non-uniformity change only the simulated **picture** of that brain, not the brain. A blurry or grainy photo of a person doesn't change how tall the person is. CNR measures the picture, so it changes; the volumes measure the anatomy, so they don't.

### Why do the simulated normal-brain images not establish anything about Alzheimer's patients?

Every image comes from **one simulated, healthy brain**. There is no patient, no disease, and no change over time. Alzheimer's research looks at things like hippocampus shrinkage across many real people over years. NeuroLens's data has none of that, so it can't show anything about the disease.

What it can honestly say is narrower: image quality affects how well gray and white matter can be told apart. Researchers who measure brain changes in Alzheimer's depend on that separation being good, which is why image quality matters to them (the About page explains this).

### What aspect of this project would you like to learn to extend using machine learning at PRIMES?

This one is yours to answer in your own words. Some directions to think about:

- **Learning to clean images:** could a model learn to remove noise from a scan? BrainWeb gives clean and noisy versions of the same brain, which is exactly the kind of training pair such a model needs.
- **Automatic tissue labelling (segmentation):** could a model learn to label gray matter, white matter and fluid? How fast does its accuracy fall as noise rises, compared with the CNR curve in NeuroLens?
- **Quality scoring:** could a model look at a scan and estimate its noise level or CNR without the ground truth?
- **Fairness and generalisation:** a model trained on one simulated brain may fail on others. NeuroLens's four extra subject models are a small place to start testing that.

---

## Part 3. The measurements

### CNR: contrast-to-noise ratio

**CNR = |average gray-matter brightness − average white-matter brightness| ÷ the typical spread of brightness inside each tissue**

- The top of the fraction is the **contrast**: how different the two tissues are.
- The bottom is the **noise**: how much brightness jumps around inside one tissue that should be uniform. Formally, it is the square root of the average of the two tissues' variances.
- A high CNR means the tissues are easy to tell apart. NeuroLens's clean Baseline Scan has CNR 12.1, and at 9% noise it is 2.8.

### NRMSE: normalised root-mean-square error

**NRMSE = RMSE ÷ (the Baseline's 99th-percentile brightness − its 1st-percentile brightness)**

- For every voxel inside the Brain Mask, take the difference between the Comparison Scan and the Baseline Scan, square it, average all those squares, then take the square root. That is the RMSE: a typical size of the error.
- Dividing by the Baseline's brightness range turns it into a fraction, so 0.121 means the typical error is about 12% of the image's range.
- The Baseline compared with itself must give exactly 0. That is the self-check.

### Pure-tissue voxel counts

These count the voxels that are at least 90% one tissue. Thick slices mix tissues, so less of the brain is pure.

Be careful with the raw counts. At 1 mm there are about 1.08 million pure gray and white voxels, and at 9 mm only about 52,000. But a 9 mm grid has only about a ninth as many voxels in total, so most of that drop is just bigger boxes, not more mixing. The fair comparison is volume: voxels × the volume of one voxel. Pure gray and white matter fill 1,076 mL at 1 mm and 471 mL at 9 mm, 56% less. That drop is the mixing, and it is part of why thick slices hurt.

If a reviewer asks "how many voxels does a 9 mm grid even have?", this is the answer, and it is why NeuroLens shows volume beside the counts. Judging H2 on volume was added after the results were seen, and the pre-registration's Deviations section says so.

---

## Part 4. The pre-registered rules, one by one

"Pre-registration" means writing down how you'll analyse the data **before** you see it, so you can't (even by accident) pick the method that gives the nicest answer. NeuroLens's rules are in `docs/preregistration.md`, and git history shows they were committed before the analysis ran.

- **R1: which voxels count as gray and white matter.** Only voxels that BrainWeb's fuzzy tissue map says are at least 90% one tissue. All slices are used, and nothing is picked by hand. For thick-slice Scans, the matching thick-slice tissue maps are used, never the 1 mm ones.
  *Why:* mixed voxels would blur the tissue averages, and hand-picking would let someone choose a flattering region.
- **R2: how NRMSE is computed.** Inside the Brain Mask (CSF, gray matter, white matter and glial matter), divided by one fixed number: the Baseline's 1st-to-99th-percentile range. NRMSE is not computed for thick slices, because those Scans are on a different grid and comparing would need resampling, which would add its own error.
  *Why:* one fixed denominator makes every NRMSE comparable, and refusing to resample keeps the numbers honest.
- **R3: intensity comparability.** NRMSE is only reported if the Comparison Scan's white-matter brightness is within 5% of the Baseline's.
  *Why:* if a scan were simply brighter overall, NRMSE would be large for a reason that isn't image quality. (CNR is unaffected by a uniform brightness change, so it is always reported.)
- **R4: the 0% noise CNR is reported as measured.** It can be much bigger than the others, because with no noise the only variation inside a tissue comes from partial volume. Charts use a normal (linear) scale and never drop that point.
  *Why:* dropping an inconvenient point, or squashing it with a log scale, would hide the truth.
- **R5: edge cases.** A missing or impossible value is left blank with a reason, never filled with 0, infinity or "not a number".
  *Why:* a 0 would look like a real measurement.
- **R6: the self-check.** The Baseline compared with itself must give an error of exactly 0, or the analysis stops.
  *Why:* if that fails, something in the code is broken, and every other number is suspect.
- **R7: the brain-region atlas gate.** The AAL3 atlas would label brain regions, but only if it lines up with the Standard Model: the same grid, at least 85% of its cortical voxels inside gray or white matter, and no visible offset.
  *What happened:* the overlap was 84.0%, just short, so the atlas was **not shipped**. The About page reports it as "attempted, alignment insufficient". This is a good example to talk about: the rule was set in advance and followed even though it gave the less exciting answer.

---

## Part 5. The results in plain words

- **Noise (H1, supported):** as noise went from 0% to 9%, CNR fell at every step (12.1 → 11.0 → 7.0 → 4.7 → 3.5 → 2.8), and NRMSE rose at every step (0 → 0.121). At 9% noise, CNR is about 77% lower than in the clean scan.
- **Slice thickness (H2, supported):** thicker slices left less pure tissue: 1,076 mL of pure gray and white matter at 1 mm, 471 mL at 9 mm. CNR also fell (12.1 at 1 mm, then 5.7, 4.5 and 3.4 at 3, 5 and 9 mm). The direction wasn't predicted in advance, so it is reported as an observation, not a confirmed prediction.
- **Non-uniformity (H3, supported):** 20% intensity non-uniformity cut CNR from 12.1 to 7.0, even with no noise at all. Uneven brightness across the head means the same tissue looks different in different places.

---

## Part 6. Questions a reviewer may ask

**What did you build, and what did the AI build?**
Answer this truthfully and in your own words. The facts are: Claude (an AI coding assistant) wrote the code, the analysis pipeline, the tests and the text. Aarush chose the topic, directed the project (decisions such as which settings to test, using pre-registration, putting the honest atlas result on the page, and what goes on the site), and studied the methods and results. Avoid "I built" or "I developed" for the code. Something like "I directed an AI coding assistant to build it, and I made the design and research decisions" is accurate if it matches what you did. The authorship line on every page says the same thing.

**Is this original research?**
No. It is a careful, reproducible measurement on a well-known public simulator, and BrainWeb was made for exactly this kind of test. The value is in doing it cleanly (one variable at a time, pre-registered, reproducible) and in making it explorable.

**Why simulated data instead of real scans?**
Two reasons. Only a simulation has a known ground truth, so the damage can be measured exactly. And simulated data has no patient-privacy issues. The trade-off is that it is one idealised brain.

**Why only one brain? Isn't that a sample size of one?**
Yes, and the project says so. The noise levels are repeated conditions of the same model, not independent people. That is why there is no statistical significance test, and why there are no claims about people.

**How do you know the numbers are right?**
- The self-check (the Baseline against itself gives exactly 0).
- Automated tests for every formula.
- Re-running the whole pipeline from a fresh copy of the repository gave identical numbers.
- The rules were fixed before the data was analysed.

**What surprised you?**
Yours to answer. Possible candidates: that non-uniformity alone, with zero noise, cut CNR by about two-fifths (42%); or that the atlas missed the threshold by just 1%.

**Why didn't thin slices fix everything? What's the trade-off?**
Thinner slices reduce partial-volume mixing, but on a real scanner they take longer and collect less signal per voxel, which means more noise. NeuroLens tests each effect separately, but in a real scanner they pull against each other.

**What would you do next?**
Some ideas:
- Test the four extra subject brains, so the results aren't from one anatomy.
- Test combinations of settings.
- Compare with a real public dataset.
- Try a machine-learning denoiser and see how much CNR it recovers (see the PRIMES question above).

**Is the data allowed to be on your website?**
Yes. BrainWeb's maintainers were asked, and replied on 2026-12-18 that the only obligation is to cite their references. Every page carries the citations (`DATA_TERMS.md` has the details).

---

## Part 7. Words to know

- **Baseline Scan:** the clean reference scan (T1, 1 mm, no noise, no non-uniformity).
- **Comparison Scan:** a scan that differs from the Baseline in exactly one setting.
- **Tissue Map:** BrainWeb's ground truth of where each tissue is. *Fuzzy* maps give each voxel a fraction from 0 to 1; the *discrete* map gives each voxel one label.
- **Brain Mask:** the voxels labelled CSF, gray matter, white matter or glial matter.
- **Partial volume:** one voxel containing more than one tissue, so its brightness is a mix.
- **Intensity non-uniformity (INU):** a smooth brightness shading across the image, caused by the scanner's coils. The same tissue looks brighter on one side.
- **Display window:** which brightness range is shown from black to white. Changing it changes how the picture looks, never the data.
- **Browser Approximation:** a rough imitation of a setting, made in your browser. It is not a BrainWeb simulation, and it is never measured.
