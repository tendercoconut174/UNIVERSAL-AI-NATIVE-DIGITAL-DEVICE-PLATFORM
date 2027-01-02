import type { Lesson } from "../../../types.ts";

const chapter = "Pictures and sound (models beyond text)";

export const SENSES: Lesson[] = [
  {
    slug: "vision-transformers", title: "Vision transformers (ViT)", chapter, minutes: 11, also: ["vit", "image patches", "patch embedding", "swin", "dino"],
    summary: "Transformers for images, which read a picture as a row of small tiles.",
    idea: {
      what: "Vision transformers are transformers that read pictures. The picture is cut into small squares, called patches, and each patch is treated like a word.",
      problem: "A convolutional network looks at small neighbourhoods. To connect the left edge of a picture with the right one, it needs many layers. And it works only for pictures. One design for pictures and text would make it much easier to combine the two.",
      example: {
        say: "A picture of 224 × 224 pixels, cut into patches of different sizes:",
        table: { head: ["Patch", "Patches per side", "Tokens", "Pairs in attention"], rows: [["32 × 32", "7", "49", "2,401"], ["16 × 16", "14", "196", "38,416"], ["8 × 8", "28", "784", "614,656"]] },
        then: "Half the side length gives four times the tokens and sixteen times the pairs. That is why most models use 14 or 16 pixels.",
      },
      words: [
        { term: "Patch", means: "a small square of the picture, for example 16 × 16 pixels." },
        { term: "Patch embedding", means: "the patch as a list of numbers, made by one shared matrix." },
        { term: "Class token", means: "an extra token without a picture. It collects what is needed for the answer." },
      ],
    },
    intuition: [
      "A transformer reads a list of tokens. It does not care what they are. So cut the picture into squares, lay them in a row, and you have a sentence whose words are **patches**.",
      "A convolutional network has to pass information along, neighbour by neighbour. Here, a patch in one corner can look straight at the opposite corner in the very first layer.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "224 × 224 picture" }, { t: "196 patches", s: "16 × 16 each", tone: "neg" }, { t: "Flatten and embed", s: "+ position", tone: "pos" }, { t: "Transformer", tone: "goal" }] }, say: "After the first step, it is exactly the transformer you already know." },
    ],
    bench: "Tap a patch to see which others it attends to.",
    experiments: [
      { try: "Tap one wall of the house.", set: { pic: "house", size: 4, at: 23, pos: 0, sharp: 12 }, see: "It finds other patches with the same upright stroke, on both walls, however far away." },
      { try: "Make the patches tiny.", set: { pic: "house", size: 2, at: 98, pos: 0.3, sharp: 6 }, see: "196 tokens and 38,416 pairs for a picture this small. Detail is expensive." },
      { try: "Make them huge.", set: { pic: "house", size: 14, at: 1, pos: 0.3, sharp: 6 }, see: "Four tokens. It is cheap, but nearly everything interesting now happens inside a patch, where attention cannot look." },
    ],
    hood: [
      "**1. Cut the picture** into equal squares.",
      "**2. Make each patch a list.** 16 × 16 pixels with 3 colours give 768 numbers. One shared matrix turns them into a vector.",
      "**3. Add the position**, so that the model knows where the patch was.",
      "**4. Add the class token** at the front.",
      "**5. Send everything through a transformer**, without a causal mask: all patches see each other.",
      "**6. Read the answer** from the class token, or from the average of all tokens.",
      "**What it has to learn.** A convolution is born knowing two things: neighbours belong together, and a pattern means the same everywhere. A vision transformer knows neither. With a million images it loses to a convolutional network, with hundreds of millions it wins. More data can replace built-in knowledge.",
    ],
    maths: [
      { say: "An image of side $H$ with patches of side $P$ gives this many tokens:", tex: "N = (H/P)^2", where: [["H", "side of the picture in pixels"], ["P", "side of a patch"]] },
      { say: "Each patch is flattened and multiplied by one shared matrix, then its position is added:", tex: "\\mathbf{z}_i = E\\,\\text{flatten}(\\text{patch}_i) + \\mathbf{p}_i", where: [["E", "the shared matrix"], ["\\mathbf{p}_i", "the vector for place $i$"]] },
      { say: "Halve the patch size and you get 4 times the tokens and 16 times the attention pairs:", tex: "N^2 = (H/P)^4", where: [["N", "number of tokens"]] },
    ],
    code: "patchify = nn.Conv2d(3, 768, kernel_size=16, stride=16)   # cut and embed in one go\nx = patchify(img).flatten(2).transpose(1, 2)              # (batch, 196, 768)\nx = torch.cat([cls_token, x], dim=1) + positions\nx = transformer(x)\nlabel = head(x[:, 0])",
    detail: {
      use: ["Large picture collections, or a model that was trained on one.", "Together with text, since both become tokens.", "Tasks in which distant parts of a picture belong together."],
      avoid: ["A few thousand pictures and no trained model.", "Small devices with a tight budget. Small convolutional networks are often faster there.", "Tiny details in huge pictures, without cutting the picture up first."],
      mistakes: [
        { see: "The accuracy is poor when you train from zero.", fix: "Start from a trained model, or use much more data and strong augmentation." },
        { see: "It fails with a different picture size.", fix: "The table of positions fits only one size. Stretch it to the new number of patches." },
        { see: "Small writing in a photo is not read.", fix: "It is smaller than a patch. Use a higher resolution or cut the picture into parts." },
      ],
    },
    practice: ["Vision transformers are the eyes of most chatbots that accept images, and of Segment Anything, which cuts any object out of a photo. Since pictures become tokens like words, the two can be mixed in one sequence."],
    quiz: [
      { q: "A 336 × 336 image with patches of 14. How many tokens?", options: ["24", "576", "112,896"], answer: 1, why: "336 / 14 = 24 per side, and 24² = 576." },
      { q: "You have only 5,000 labelled images. What is the best start?", options: ["Train a vision transformer from scratch", "Fine-tune a pretrained model"], answer: 1, why: "Without lots of data, a transformer cannot learn what a convolution knows from the start. Pretraining supplies it." },
    ],
    deeper: ["Trained without labels, vision transformers develop attention maps that outline objects, although nobody told them what an object is. This was seen first with DINO. It hints that good representations can grow from pictures alone, which is the theme of the JEPA lesson."],
  },
  {
    slug: "multimodal-models", title: "Multimodal models", chapter, minutes: 14, also: ["clip", "vision language model", "vlm", "image and text", "zero-shot", "ocr", "video", "siglip"],
    summary: "Models that connect several kinds of input, such as pictures and text.",
    idea: {
      what: "Multimodal models are models that work with more than one kind of input, for example pictures and text together. They turn both into vectors in the same space, so that a photo and its description lie close together.",
      problem: "A picture classifier knows only the classes it was trained on. If you want “a red bicycle in the snow”, you have to collect photos and train again. But people have already written billions of descriptions next to pictures on the web. A model that connects the two can be asked anything in words.",
      example: {
        say: "One photo of a cat and three captions, all as vectors. The cosine says how well they fit. Dividing by a temperature of 0.1 and softmax give chances.",
        table: { head: ["Caption", "Cosine", "÷ 0.1", "Chance"], rows: [["a cat", "0.30", "3.0", "62%"], ["a dog", "0.22", "2.2", "28%"], ["a car", "0.12", "1.2", "10%"]] },
        then: "No cat detector was trained. The caption “a cat” simply lies nearest. For a new class, you write a new caption.",
      },
      words: [
        { term: "Modality", means: "a kind of input: text, picture, sound, video." },
        { term: "Shared space", means: "one map on which pictures and texts can be compared." },
        { term: "Zero-shot", means: "solving a task without examples of it, here by comparing with words." },
        { term: "Vision-language model", means: "a language model that can also read pictures." },
      ],
    },
    intuition: [
      "The word “apple”, a photo of an apple and the crunch of a bite all point to the same thing. If a model could put all three in **the same place on one map**, it could go from any one to any other.",
      "That is what multimodal models do. A picture encoder and a text encoder are trained so that a picture lands next to its own caption, and far from everybody else's.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0.9, 0.1, 0], [0.1, 0.8, 0.1], [0, 0.2, 0.9]], rows: ["photo of a cat", "photo of a car", "photo of a cake"], cols: ["“cat”", "“car”", "“cake”"], name: "similarity" }] }, say: "The diagonal should be high and everything else low. That is the whole training goal of CLIP, over 400 million pairs." },
      { d: { kind: "flow", nodes: [{ t: "Picture → patches", tone: "neg" }, { t: "Text → tokens", tone: "pos" }, { t: "One sequence" }, { t: "Language model", tone: "goal" }] }, say: "Chat models with eyes go a step further: picture tokens are translated into the language model's space and put right into the prompt." },
    ],
    bench: "It learned five captions from 150 small drawings when you opened this page. Now draw something of your own.",
    experiments: [
      { try: "Show it a house it has not seen.", set: { pic: 1, sharp: 8 }, see: "The house caption comes first. There is no “house button” inside: the picture landed near the words *a house*." },
      { try: "Turn the sharpness up.", set: { pic: 2, sharp: 25 }, see: "Same similarities, but the softmax now sounds much more certain. The confidence you see depends on this one number, so do not read it as proof." },
      { try: "Clear the picture and draw a triangle or a letter.", see: "It must choose one of its five captions, because it knows no others. It will name the closest one, confidently. That is worth remembering when a large model describes something unusual." },
    ],
    hood: [
      "**Connecting two kinds (CLIP):**",
      "**1. Collect pairs** of pictures and captions, 400 million in the first version.",
      "**2. Encode both** with two networks, one for each kind.",
      "**3. Compare all with all** in a batch. The right pairs should score high and all others low.",
      "**4. Train** until pictures and their captions lie together.",
      "**Talking about pictures (vision-language models):**",
      "**5. Take the patches** of a vision transformer and translate them into the space of a language model, with a small network.",
      "**6. Put them into the prompt** like words, and let the language model answer.",
      "**About the bench.** The picture side is simple: it measures how much edge there is in four directions in each region. A learned matrix carries that into caption space. The trick of learning a bridge into a shared space is the same as in CLIP.",
    ],
    maths: [
      { say: "Encode both, and compare by cosine:", tex: "s_{ij} = \\cos\\big(f(\\text{image}_i),\\ g(\\text{text}_j)\\big)", where: [["f, g", "the two encoders"]] },
      { say: "Turn the row for one picture into chances over captions, with temperature $\\tau$:", tex: "p(\\text{text}_j\\mid\\text{image}_i) = \\frac{e^{s_{ij}/\\tau}}{\\sum_k e^{s_{ik}/\\tau}}", where: [["\\tau", "the temperature. Small values make the choice sharper"]] },
    ],
    code: "image_vec = F.normalize(image_encoder(images), dim=-1)\ntext_vec = F.normalize(text_encoder(captions), dim=-1)\nlogits = image_vec @ text_vec.T / temperature\ntarget = torch.arange(len(images))              # picture i belongs to caption i\nloss = (F.cross_entropy(logits, target) + F.cross_entropy(logits.T, target)) / 2",
    detail: {
      use: ["Searching pictures with words.", "Sorting pictures into classes that change often.", "Reading receipts, forms and charts.", "Describing pictures for people who cannot see them."],
      avoid: ["Measuring and exact counting. Use a model for object detection.", "Medical or safety decisions without a test on your own pictures."],
      mistakes: [
        { see: "It describes things that are not in the picture.", fix: "It fills gaps with what usually occurs. Ask for the place of each thing, or check with a detector." },
        { see: "It mixes up left and right, or who does what to whom.", fix: "Models such as CLIP know what is in a picture better than how it is arranged. Test this explicitly." },
        { see: "Writing in the picture decides the answer.", fix: "A label is a strong cue for these models. Be careful with pictures from strangers." },
      ],
    },
    practice: ["Searching your photos for “dog on a beach” works like this, without anyone having tagged them. Such models also guide image generators, describe pictures for blind people and read charts and receipts."],
    quiz: [
      { q: "You want to add the category “zebra” to a CLIP classifier. What do you need?", options: ["Thousands of labelled zebra photos to train a new head", "Just the text “a photo of a zebra”, encoded and compared", "A zebra example in every prompt the classifier ever sees"], answer: 1, why: "Encode the text, compare, done. This is **zero-shot** classification." },
      { q: "CLIP is shown an apple with a paper label that says “iPod”. It answered “iPod”. Why?", options: ["Text in pictures is a strong cue in the web images it learned from", "Apples and iPods share shapes that CLIP cannot tell apart", "The label covered the apple, so only the word was visible"], answer: 0, why: "It learned from web pictures, where writing often names the thing shown. This is a real, documented attack." },
    ],
    deeper: ["There are two main designs. **Late fusion** joins a finished vision encoder to a finished language model by a small adapter: cheap and quick to build. **Early fusion** trains one model on mixed sequences of picture, text and sound tokens from the start. That is costlier, but such a model can also produce pictures and speech, not only read them.", "Video is the hardest, as an hour of it gives far more tokens than a book. So most models look at a few pictures per second. How sound is turned into tokens is the subject of the next lesson."],
  },
  {
    slug: "speech-recognition", title: "Speech recognition", chapter, minutes: 14, also: ["asr", "speech to text", "spectrogram", "mel spectrogram", "ctc", "whisper", "text to speech", "tts", "audio tokens", "wav2vec", "fourier transform"],
    summary: "Turn sound into a picture of pitches, and the picture into letters.",
    idea: {
      what: "Speech recognition is turning spoken sound into written text. The sound is first turned into a picture that shows which pitches are loud at each moment, and a network reads letters from this picture.",
      problem: "One second of sound is a row of 16,000 numbers. The same word looks completely different in these numbers each time, faster or slower, higher or lower. And nobody marks where one letter ends and the next begins.",
      example: {
        say: "A network names a letter for each short stretch of sound. A dash means “nothing new”. Then two rules make a word of it: join repeated letters, then drop the dashes.",
        table: { head: ["What the network says", "Repeats joined", "Dashes dropped"], rows: [["hh-ee-ll-ll-oo", "h-e-l-l-o", "hello"], ["h--eee--llll-o", "h-e-l-o", "helo"], ["-h-e-l-l-o----", "-h-e-l-l-o-", "hello"]] },
        then: "Fast and slow speech give the same word. The dash is needed for double letters: without one between them, the two l's become one, as in the second row.",
      },
      words: [
        { term: "Spectrogram", means: "a picture of sound: time to the right, pitch upwards, brightness for loudness." },
        { term: "Frame", means: "one short stretch of sound, usually 25 milliseconds. It gives one column of the picture." },
        { term: "Hertz", means: "vibrations per second. A higher number is a higher pitch." },
        { term: "CTC", means: "the method with the dash. It lets a network learn without anyone marking where each letter stands." },
      ],
    },
    intuition: ["A sheet of music shows at each moment which notes sound. A spectrogram is the same for speech, written by a machine. After some practice, people can read words from it. A network learns it from thousands of hours of examples."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Sound", s: "16,000 numbers a second" }, { t: "Spectrogram", s: "100 columns a second", tone: "neg" }, { t: "Network", s: "a letter per column", tone: "pos" }, { t: "Join and drop" }, { t: "Text", tone: "goal" }] }, say: "Each step makes the data shorter and more meaningful." },
      { d: { kind: "bars", items: [{ t: "a", v: 0.73, note: "730 and 1,090 hertz", tone: "pos" }, { t: "i", v: 0.27, note: "270 and 2,290 hertz", tone: "neg" }, { t: "u", v: 0.3, note: "300 and 870 hertz", tone: "goal" }] }, say: "Each vowel has two strong pitches, made by the shape of the mouth. The bars show the lower one." },
    ],
    bench: "The page speaks vowels made of two tones each, and then tries to hear them. A simple comparison with the known pitches takes the place of the network.",
    experiments: [
      { try: "Say all five vowels without noise.", set: { word: "aeiou", noise: 0, wide: 30 }, see: "Two bright lines for each vowel, and all five are heard. For e and i the lines are far apart, for o and u close together." },
      { try: "Say a a, first without a pause.", set: { word: "aa", noise: 0, wide: 30 }, see: "Only one a is heard. Nothing in the sound says that there were two. Choose “apart” and the dashes keep them apart." },
      { try: "Add some noise and use very short pieces.", set: { word: "aeiou", noise: 1.5, wide: 8 }, see: "Many wrong letters. In 8 milliseconds there are too few vibrations to tell the pitch. With 30 milliseconds, all but one letter is right again." },
      { try: "Use very long pieces.", set: { word: "aeiou", noise: 0, wide: 250 }, see: "The pitches are sharp now, but the letters run into each other. An extra u appears between i and o. You cannot have exact pitch and exact time at once." },
    ],
    hood: [
      "**1. Cut the sound into frames** of about 25 milliseconds, a new one every 10.",
      "**2. Find the pitches in each frame.** The Fourier transform compares the frame with a wave of each pitch and gives a strength for each.",
      "**3. Arrange the pitches as the ear does**, fine at the bottom and coarse at the top (the **mel** scale), and take the logarithm of the loudness. Usual are 80 to 128 bands.",
      "**4. A network reads the picture**, today mostly a transformer.",
      "**5. Way one: CTC.** The network names a letter or a dash for each frame, all at once. This is fast and works while someone is speaking.",
      "**6. Way two: a decoder** writes the text word by word and looks at the sound by cross-attention. **Whisper** works like this. It also knows which sentences make sense, and can translate.",
      "**The other direction, speaking.** Sound is turned into tokens from a learned list. A language model writes such tokens, and a second network turns them back into sound.",
    ],
    maths: [
      { say: "Strength of one pitch $f$ in a frame of $n$ numbers:", tex: "S(f) = \\left|\\sum_{t=0}^{n-1} x_t\\, e^{-2\\pi i f t/r}\\right|", where: [["x_t", "the sound at step $t$"], ["r", "numbers per second, for example 16,000"], ["e^{-2\\pi i\\dots}", "a sine and a cosine wave of this pitch, written in one symbol"]] },
      { say: "Two pitches can be told apart only if they differ by about", tex: "\\Delta f \\approx \\frac{1}{\\text{length of the frame}}", where: [["\\Delta f", "in hertz. With 25 milliseconds it is 40 hertz, with 8 milliseconds 125 hertz"]] },
      { say: "CTC adds up the chances of all rows of letters and dashes that become the right text:", tex: "P(\\text{text}) = \\sum_{\\text{rows}\\,\\to\\,\\text{text}}\\ \\prod_t p_t(\\text{letter}_t)", where: [["p_t", "the chances that the network gives at frame $t$. So nobody has to say which row is the right one"]] },
      { say: "Quality is measured as the word error rate:", tex: "\\text{WER} = \\frac{\\text{replaced} + \\text{missing} + \\text{extra words}}{\\text{words in the right text}}", where: [["\\text{WER}", "3 mistakes in 50 words are 6%"]] },
    ],
    code: "import whisper                         # pip install openai-whisper\n\nmodel = whisper.load_model(\"small\")\nresult = model.transcribe(\"meeting.mp3\")\nprint(result[\"text\"])\n\n# The rule of CTC, on its own\nfrom itertools import groupby\ndef collapse(row):\n    return \"\".join(c for c, _ in groupby(row) if c != \"-\")\n\nassert collapse(\"hh-ee-ll-ll-oo\") == \"hello\"",
    detail: {
      use: ["Subtitles, notes of meetings, voice control, search in recordings.", "**CTC models** for live subtitles and small devices.", "**Decoder models** for finished recordings and many languages."],
      avoid: ["Court or medical records without a person who checks them.", "Recording people without their consent."],
      mistakes: [
        { see: "In silence, the program writes sentences that nobody said.", fix: "Decoder models invent text when there is nothing to hear. Cut out silence first with a small detector for speech." },
        { see: "Names and technical terms are wrong.", fix: "Give the model a list of them as a hint, if it allows this, or correct the text afterwards with a language model that knows the list." },
        { see: "It works well for some speakers and badly for others.", fix: "Measure the error rate for each group and accent. Add recordings of those who are missing in the training data." },
      ],
    },
    practice: ["An open model such as Whisper runs on a laptop and handles about a hundred languages.", "The microphone counts more than the model. A headset in a quiet room beats any improvement of the software."],
    quiz: [
      { q: "The network gives “b-oo-o-k”. Which word is that with the CTC rules?", options: ["bok", "book", "boook"], answer: 1, why: "Repeats are joined first: b-o-o-k. The dash between the o's keeps them apart. Then the dashes are dropped." },
      { q: "Why are frames not made much shorter, to be exact in time?", options: ["The pitch can then no longer be told from the vibrations", "The audio files would become too large to store or stream", "Shorter frames would need a much larger vocabulary of sounds"], answer: 0, why: "To recognise a pitch, you need several of its vibrations. A deep voice with 100 hertz vibrates only once in 10 milliseconds." },
    ],
    deeper: ["Labelled speech is expensive, plain recordings are not. So models such as **wav2vec 2.0** first learn from sound alone: parts are hidden and must be guessed. After that, a few minutes to hours of labelled speech are enough for a usable result. This opened the way for languages with little data.", "Newer assistants skip the text in between: they take in sound tokens and answer with sound tokens. So they can also hear and express tone, laughter and pauses."],
  },
  {
    slug: "jepa", title: "JEPA: predicting meaning, not pixels", chapter, minutes: 14, also: ["joint embedding predictive architecture", "representation learning", "world model", "i-jepa", "v-jepa", "latent prediction", "collapse"],
    summary: "Learn from pictures and video by predicting a summary of the missing part.",
    idea: {
      what: "JEPA is a way to learn from pictures and video without labels: a part is hidden, and the model predicts a short summary of it, not its pixels. The name stands for joint embedding predictive architecture.",
      problem: "A model that must predict every pixel of the next picture in a video spends most of its effort on leaves, waves and noise, which nobody can predict. What matters, such as where the ball is going, is only a small part of its grade.",
      example: {
        say: "The next picture has two parts: the place of a ball, and the flicker of a leaf, which is pure chance. The model guesses the ball well and can only guess 0.5 for the leaf.",
        table: { head: ["", "True", "Predicted", "Squared error"], rows: [["ball", "0.8", "0.7", "0.01"], ["leaf", "1.0", "0.5", "0.25"], ["error in pixels", "", "", "0.26, nearly all from the leaf"], ["error in the summary (ball only)", "", "", "0.01"]] },
        then: "If the model is graded on pixels, the leaf drowns the ball. If it is graded on a summary that leaves the leaf out, it learns about the ball.",
      },
      words: [
        { term: "Encoder", means: "the network that turns a picture into its summary, a vector." },
        { term: "Predictor", means: "the network that guesses the summary of the hidden part." },
        { term: "Target encoder", means: "a slow copy of the encoder that makes the right answers." },
        { term: "Collapse", means: "the encoder gives the same summary for everything. Then every prediction is right and worth nothing." },
      ],
    },
    intuition: [
      "You throw a ball in a park. You can predict where it will land. You cannot predict how each leaf on each tree will flutter meanwhile, and you do not try. You predict **the important part** and ignore the rest.",
      "A model that must predict every pixel gets no such choice. Most of its effort goes into the leaves. JEPA, proposed by Yann LeCun and colleagues, predicts in a space of **summaries** instead. What cannot be predicted may simply be left out of the summary.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "What you see", tone: "neg" }, { t: "Encoder", s: "summary" }, { t: "Predictor", tone: "pos" }, { t: "≈ summary of what comes next", tone: "goal" }] }, say: "JEPA stands for **joint embedding predictive architecture**. Both sides are encoded, and the prediction is compared there, never in pixels." },
      { d: { kind: "bars", items: [{ t: "Generative", v: 1, tone: "pos", note: "predicts all details" }, { t: "Contrastive", v: 0.4, tone: "neg", note: "tells pairs apart, needs negatives" }, { t: "JEPA", v: 0.4, tone: "goal", note: "predicts the summary" }] }, say: "Three ways to learn from data without labels." },
    ],
    bench: "A bright ball moves along a strip of 24 pixels. Every second pixel flickers at random.",
    experiments: [
      { try: "Play the film with plenty of flicker.", set: { noise: 0.8, guard: true, frame: 0, playing: true }, see: "The bars show where the pixel model loses points: almost only on flickering pixels, about which it can do nothing. On the right, each frame is just two numbers, and they walk round in a ring as the ball goes round the strip." },
      { try: "Remove the flicker.", set: { noise: 0, guard: true, frame: 0, playing: true }, see: "Now pixels are easy to predict and both ways work. Predicting pixels is not wrong. It is wasteful when the world is full of unpredictable detail, and the real world is." },
      { try: "Take away the guard against collapse.", set: { noise: 0.8, guard: false, frame: 0, playing: false }, see: "All frames end up at one point. The prediction error is zero, and the summary says nothing. Much of the craft in this field is about preventing precisely this." },
    ],
    hood: [
      "**1. Hide large blocks** of a picture or a video.",
      "**2. Encode what is visible.**",
      "**3. Encode the whole picture** with the target encoder. Its result for the hidden places is the right answer.",
      "**4. Predict** the summaries of the hidden places from the visible ones.",
      "**5. Compare the summaries**, never the pixels, and adjust encoder and predictor.",
      "**6. Let the target encoder follow** slowly. It is a moving average of the encoder, and no gradient flows into it. This helps to prevent collapse.",
      "**About the bench.** It uses the simplest possible version: the encoder is a matrix that picks the two directions of a frame that best predict the next one. Flicker is not repeated from one frame to the next, so hardly any of it gets in.",
    ],
    maths: [
      { say: "A generative model is graded on every pixel of the target $\\mathbf{y}$:", tex: "L_{pixel} = \\lVert \\hat{\\mathbf{y}} - \\mathbf{y}\\rVert^2", where: [["\\hat{\\mathbf{y}}", "the predicted picture"], ["\\mathbf{y}", "the true one"]] },
      { say: "JEPA is graded in the space of an encoder $E$:", tex: "L_{JEPA} = \\lVert P(E(\\mathbf{x})) - \\bar E(\\mathbf{y})\\rVert^2", where: [["E", "the encoder"], ["\\bar E", "the target encoder"], ["P", "the predictor"], ["\\mathbf{x}", "the visible part"]] },
      { say: "The danger: an encoder that maps everything to zero scores perfectly. So something must keep the summaries spread out, for example:", tex: "\\text{Var}\\big(E(\\mathbf{x})\\big) \\ge 1", where: [["\\text{Var}", "how much the summaries differ from picture to picture"]] },
    ],
    code: "target = ema_encoder(image).detach()               # no gradient here\ncontext = encoder(visible_patches(image))\npred = predictor(context, hidden_positions)\nloss = (pred - target[hidden_positions]).abs().mean()\n\nema_encoder = 0.996 * ema_encoder + 0.004 * encoder   # in words",
    detail: {
      use: ["Learning from large amounts of video or pictures without labels.", "Robots and planning, where you must know what happens next, and not how it looks in detail.", "As a starting point for recognising actions or objects with few labels."],
      avoid: ["Producing pictures. JEPA has no way back from a summary to pixels.", "Text, where predicting the next word works very well."],
      compare: { head: ["Way of learning", "Predicts", "Danger"], rows: [["Generative", "every pixel", "effort goes into details"], ["Contrastive", "which two belong together", "needs many wrong pairs"], ["JEPA", "the summary of a hidden part", "collapse"]] },
      mistakes: [
        { see: "The loss falls to nearly zero very early.", fix: "Check whether all summaries are the same. This is collapse. Look at how much they vary." },
        { see: "The summaries are of little use for your task.", fix: "The hidden blocks were too small, so that local texture was enough to guess them. Hide larger ones." },
      ],
    },
    practice: ["I-JEPA learns from images, V-JEPA from video. V-JEPA 2 was first trained on about a million hours of video and then, with only some 62 hours of robot data, could plan simple movements for a robot arm by imagining the result of each action. That is the hope behind **world models**: learn how things behave by watching, then plan."],
    quiz: [
      { q: "Why does JEPA not produce pictures?", options: ["It never learns to go from summaries back to pixels", "It is too small to hold a decoder alongside the encoder", "Producing pictures would make its summaries less abstract"], answer: 0, why: "It has no decoder. Its product is the encoder: a good representation for other tasks." },
      { q: "The loss of your JEPA drops to exactly 0 within minutes. What now?", options: ["Celebrate: zero loss means the representations are perfect", "Check whether all the embeddings have collapsed to the same", "Lower the learning rate so the loss falls more slowly"], answer: 1, why: "That is the signature of collapse." },
    ],
    deeper: ["Is predicting pixels or words really the wrong path to understanding? Opinions differ. Text is already a highly condensed summary of the world, so predicting it directly works very well. For video, most of the signal is detail nobody needs. This may be why language models flourished first, and why the argument about the right target is mainly about vision and robotics."],
  },
];
