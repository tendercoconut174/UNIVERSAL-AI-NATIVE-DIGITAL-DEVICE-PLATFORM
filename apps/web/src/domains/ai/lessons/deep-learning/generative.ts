import type { Lesson } from "../../../types.ts";

const chapter = "Generative models (making new data)";

export const GENERATIVE: Lesson[] = [
  {
    slug: "autoencoders", title: "Autoencoders", chapter, minutes: 14, also: ["bottleneck", "latent space", "denoising", "representation learning", "compression", "encoder and decoder", "reconstruction error"],
    summary: "Networks that learn to compress data and to restore it.",
    idea: {
      what: "Autoencoders are networks that squeeze their input into a few numbers and then rebuild it from them. To succeed, they must find out what is essential about the data, and nobody has to label anything.",
      problem: "You have ten thousand pictures and no labels. Still, you would like to know what they have in common and what makes each one special. If a network can describe a picture in two numbers so well that another one can redraw it, then those two numbers must hold what matters.",
      example: {
        say: "All our data follows one pattern: each number is one, two, three or four times the same amount. So one code number is enough. The encoder takes the mean and divides it by 2.5. The decoder multiplies the code by 1, 2, 3 and 4.",
        table: { head: ["Input", "Code", "Rebuilt", "Largest error"], rows: [["2, 4, 6, 8", "2", "2, 4, 6, 8", "0"], ["3, 6, 9, 12", "3", "3, 6, 9, 12", "0"], ["2, 4, 6, 20", "3.2", "3.2, 6.4, 9.6, 12.8", "7.2"]] },
        then: "Data that follows the pattern comes back unharmed. The last row does not follow it, and the error gives it away. This is how autoencoders find faulty parts and strange payments.",
      },
      words: [
        { term: "Encoder", means: "the first half, which squeezes the input into a code." },
        { term: "Code (latent vector)", means: "the few numbers in the middle." },
        { term: "Decoder", means: "the second half, which rebuilds the input from the code." },
        { term: "Bottleneck", means: "the narrow place in the middle that forces the network to choose." },
        { term: "Reconstruction error", means: "how far the rebuilt version is from the original." },
      ],
    },
    intuition: ["Describe a painting over the phone so well that a friend can paint it again, but use only two numbers. You would have to find out what really distinguishes one painting from the next, and you both would have to agree on what the numbers mean."],
    picture: [
      { d: { kind: "net", layers: [{ n: 6, name: "picture" }, { n: 4, name: "encoder" }, { n: 2, name: "code" }, { n: 4, name: "decoder" }, { n: 6, name: "rebuilt" }] }, say: "Everything the decoder knows about the picture has to pass through the two numbers in the middle." },
    ],
    bench: "Each picture shows a ball somewhere on a square of 8 × 8 pixels. The network is never told that.",
    experiments: [
      { try: "Train with two code numbers.", set: { k: 2, noise: 0, playing: true }, see: "After 80 rounds the new pictures come back almost unchanged. In the map, colours are sorted: the network has invented coordinates." },
      { try: "Leave it only one number.", set: { k: 1, noise: 0, playing: true }, see: "The error stays several times higher. A square cannot be laid out along a line without tearing neighbours apart." },
      { try: "Give it five.", set: { k: 5, noise: 0, playing: true }, see: "Better again, but the big step was from one to two. A ball on a square has two degrees of freedom. The extra numbers mostly make the code easier to learn." },
      { try: "Spoil the input with noise.", set: { k: 2, noise: 0.3, playing: true }, see: "The rebuilt pictures are cleaner than what went in. Noise does not fit through the bottleneck, but the position of the ball does." },
    ],
    hood: [
      "**1. Put a picture into the encoder.** Each layer is smaller than the one before.",
      "**2. In the middle, only a few numbers are left:** the code.",
      "**3. The decoder does the reverse** and gives a picture of the original size.",
      "**4. Compare the result with the input**, pixel by pixel. The input is its own right answer.",
      "**5. Send the blame back** through the decoder, the code and the encoder. It is ordinary backpropagation through one network with a narrow waist.",
      "**6. Afterwards, use the half you need:** the encoder to compress or compare, or both to find what does not fit.",
      "**On the bench** the two networks are 64 → 20 → code and code → 20 → 64, about 2,700 weights for a code of two numbers.",
    ],
    maths: [
      { say: "Encoder $e$ and decoder $d$, one after the other:", tex: "z = e(x) \\qquad \\hat{x} = d(z)", where: [["e", "the encoder"], ["z", "the code"], ["d", "the decoder"], ["\\hat x", "the rebuilt version"]] },
      { say: "The loss compares the result with the input itself. No labels are needed:", tex: "\\mathcal{L} = \\frac1n\\sum_i \\lVert x_i - d(e(x_i))\\rVert^2", where: [["n", "the number of examples"], ["\\lVert\\cdot\\rVert^2", "the squared distance: all pixel errors squared and added"]] },
      { say: "In a **denoising** autoencoder, the input is spoiled first and the clean picture is the target:", tex: "\\mathcal{L} = \\frac1n\\sum_i \\lVert x_i - d(e(x_i+\\text{noise}))\\rVert^2" },
    ],
    code: "encoder = nn.Sequential(nn.Linear(64, 20), nn.Tanh(), nn.Linear(20, 2))\ndecoder = nn.Sequential(nn.Linear(2, 20), nn.Tanh(), nn.Linear(20, 64), nn.Sigmoid())\n\nfor x in batches:                       # pictures only, no labels\n    loss = F.binary_cross_entropy(decoder(encoder(x)), x)\n    loss.backward(); opt.step(); opt.zero_grad()",
    detail: {
      use: ["Finding the unusual when you only have examples of the normal.", "Shrinking data for another model that works on the codes.", "Cleaning noisy pictures or sound, trained on clean ones that you spoil yourself."],
      avoid: ["Ordinary compression of files. JPEG and MP3 are better and need no training.", "Inventing new data. Random codes mostly give garbage. The next lesson repairs that.", "The structure is simple and straight. Principal components are quicker."],
      mistakes: [
        { see: "Everything is rebuilt perfectly, but the codes are useless.", fix: "The middle is too wide, so the network simply copies. Make it narrower or add noise to the input." },
        { see: "Faulty parts are rebuilt well too.", fix: "The network is too strong, or faulty examples were in the training data. Narrow the middle and clean the data." },
        { see: "Rebuilt pictures are blurred.", fix: "The squared error rewards an average of all possibilities. Add a loss that compares features, or a critic as in a GAN." },
      ],
    },
    practice: ["Banks and factories train autoencoders on normal cases only. Something unusual is then rebuilt badly, and a large error raises the alarm. Image generators such as Stable Diffusion do their work inside the code of an autoencoder, because it is far smaller than the picture."],
    quiz: [
      { q: "What would an autoencoder without a bottleneck learn?", options: ["To copy its input", "A very good code", "To cluster the inputs"], answer: 0, why: "If everything fits through, copying is the easiest answer and nothing has to be understood." },
      { q: "Why is there no need for labels?", options: ["The input is also the right answer", "The decoder produces the labels", "The labels hide in the code"], answer: 0, why: "This makes it self-supervised: the question and the answer come from the same data." },
    ],
    deeper: ["The bottleneck does not have to be narrow. A **sparse** autoencoder has a very wide middle, but only a few units may be active at a time. Applied to the inside of a language model, its units often turn out to stand for ideas people can name. That is one of the main tools for looking into these models."],
  },
  {
    slug: "variational-autoencoders", title: "Variational autoencoders (VAEs)", chapter, minutes: 16, also: ["vae", "latent variable", "elbo", "reparameterization trick", "generative model", "beta-vae", "conditional vae", "vq-vae", "posterior collapse"],
    summary: "Autoencoders that can also create new examples.",
    idea: {
      what: "Variational autoencoders are autoencoders that describe each picture by a small cloud of codes instead of a single one. The clouds overlap and fill the space, so that a random code gives a sensible new picture.",
      problem: "You train an ordinary autoencoder on faces and then feed random codes into its decoder, hoping for new faces. You get smears. The codes of real faces lie scattered like houses in a wide landscape, and a random point usually hits an empty field. For inventing, you need a landscape without empty fields.",
      example: {
        say: "The encoder does not answer “the code is 2”, but “about 2, give or take 0.5”. The code is then drawn at random: 2 + 0.5 × luck, where luck comes from a bell curve.",
        table: { head: ["Luck", "Calculation", "Code"], rows: [["−1", "2 + 0.5 × (−1)", "1.5"], ["0", "2 + 0.5 × 0", "2.0"], ["1", "2 + 0.5 × 1", "2.5"]] },
        then: "In every round the decoder gets another code for the same picture, so it has to cope with the whole range from about 1 to 3. This way, neighbouring codes learn to mean similar pictures, and no gaps are left between them.",
      },
      words: [
        { term: "Cloud", means: "a small bell curve around a middle point. The encoder gives its middle and its width." },
        { term: "Sampling", means: "drawing a random point from a cloud." },
        { term: "KL term", means: "the pull that keeps all clouds near the centre and not too narrow." },
        { term: "β (beta)", means: "how strong that pull is." },
      ],
    },
    intuition: ["An autoencoder's codes are like a map with houses here and there and wilderness in between. A variational autoencoder builds a town: every picture gets a garden and not just a point, and all gardens must fit around the market square. Wherever you drop a pin, you land in somebody's garden."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "picture" }, { t: "middle and width", s: "of a cloud", tone: "pos" }, { t: "draw a point", s: "at random", tone: "goal" }, { t: "picture", s: "rebuilt" }] }, say: "The encoder answers with a small bell curve. The decoder gets a random draw from it, so it must cope with every point of the cloud." },
    ],
    bench: "The same pictures of a ball as in the last lesson, now with clouds and a pull.",
    experiments: [
      { try: "Train without any pull.", set: { beta: 0, playing: true }, see: "The codes drift far apart. New pictures are rebuilt well, but most invented ones are smears, because random points land between the clouds." },
      { try: "Train with a moderate pull.", set: { beta: 0.5, playing: true }, see: "The clouds fill the dashed circle, and most invented pictures show one clean ball. Rebuilding is a little less exact. That is the price." },
      { try: "Drag the white point slowly across the middle.", set: { beta: 0.5 }, see: "The ball glides over the square. Every step in the code is a small step in the picture." },
      { try: "Pull far too hard.", set: { beta: 5, playing: true }, see: "All clouds become the same standard bell curve and say nothing about the picture. The decoder answers with one grey average. This is called **posterior collapse**." },
    ],
    hood: [
      "**1. The encoder gives two lists:** the middle of the cloud and its width. It gives the logarithm of the width, so that the width is always positive.",
      "**2. Draw a code:** middle + width × a random number.",
      "**3. The decoder rebuilds** the picture from this code.",
      "**4. Loss, part one:** how far is the rebuilt picture from the original?",
      "**5. Loss, part two:** how far is the cloud from a standard bell curve? This pulls all clouds to the centre and stops them from shrinking to points.",
      "**6. Train on the sum.** The factor β decides which part wins.",
      "**7. To invent something**, forget the encoder. Draw a random code from the standard bell curve and decode it.",
    ],
    maths: [
      { say: "The encoder gives a mean and a spread. The code is a random draw:", tex: "z = \\mu(x) + \\sigma(x)\\cdot\\varepsilon, \\qquad \\varepsilon\\sim\\mathcal{N}(0,1)", where: [["\\mu(x)", "the middle of the cloud for picture $x$"], ["\\sigma(x)", "its width"], ["\\varepsilon", "the luck, drawn from a standard bell curve"]] },
      { say: "Written like this, the luck $\\varepsilon$ comes from outside, and slopes can flow through $\\mu$ and $\\sigma$. This is the **reparameterization trick**." , tex: "\\frac{\\partial z}{\\partial\\mu}=1 \\qquad \\frac{\\partial z}{\\partial\\sigma}=\\varepsilon" },
      { say: "The loss has two parts: rebuild the picture, and keep the cloud near a standard bell curve:", tex: "\\mathcal{L} = \\text{rebuilding error} + \\beta\\, D_{KL}\\big(\\mathcal{N}(\\mu,\\sigma^2)\\,\\|\\,\\mathcal{N}(0,1)\\big)", where: [["\\beta", "the strength of the pull"], ["D_{KL}", "how different two bell curves are"]] },
      { say: "For bell curves the second part has a simple form:", tex: "D_{KL} = \\tfrac12\\sum_j\\big(\\mu_j^2+\\sigma_j^2-\\ln\\sigma_j^2-1\\big)", where: [["j", "runs over the numbers of the code"]] },
    ],
    code: "mu, log_var = encoder(x).chunk(2, dim=-1)\nz = mu + torch.exp(0.5 * log_var) * torch.randn_like(mu)\nx_hat = decoder(z)\n\nrebuild = F.binary_cross_entropy(x_hat, x, reduction='sum')\nkl = 0.5 * (mu**2 + log_var.exp() - log_var - 1).sum()\nloss = rebuild + beta * kl",
    detail: {
      use: ["You want a smooth map of your data that you can walk through.", "Shrinking pictures for another generator, as in Stable Diffusion.", "Searching for new designs, such as molecules, by moving through the codes."],
      avoid: ["The sharpest pictures are the goal. Diffusion models are better.", "You only need a compact code and never invent anything. An ordinary autoencoder is simpler."],
      mistakes: [
        { see: "The decoder always gives the same grey average.", fix: "The pull is too strong and the codes say nothing (posterior collapse). Lower β, or raise it slowly from 0." },
        { see: "Rebuilding is fine, but invented pictures are smears.", fix: "The pull is too weak, and there are gaps. Raise β." },
        { see: "Training breaks down with NaN.", fix: "The logarithm of the width ran away. Limit it to a sensible range, for example −10 to 10." },
      ],
      compare: { head: ["", "Autoencoder", "VAE"], rows: [["A picture becomes", "a point", "a small cloud"], ["Random codes give", "mostly garbage", "mostly sensible pictures"], ["Rebuilding", "a bit sharper", "a bit softer"]] },
    },
    practice: ["VAEs alone give slightly blurred pictures, since they average over what they are unsure about. Their strength is a smooth, well-behaved code. Image generators use one to shrink pictures before a diffusion model does the creative work. Chemists search the code of a VAE for new molecules."],
    quiz: [
      { q: "Why does a plain autoencoder make a poor generator?", options: ["Its decoder is too small to rebuild the pictures well", "Random codes land where the decoder never trained", "Its bottleneck throws away all the detail"], answer: 1, why: "Nothing in its training says what should happen between the codes of real pictures." },
      { q: "You raise β. What happens to the rebuilt pictures?", options: ["They become less exact overall", "They become sharper overall", "They vary more between samples"], answer: 0, why: "More pull means more overlap between clouds, so the decoder knows less precisely which picture is meant." },
    ],
    deeper: [
      "The loss is not an invention. It is a bound: the negative loss with $\\beta=1$ is always at most the logarithm of the probability the model gives to the data, so lowering it raises that probability from below (the **evidence lower bound**). In terms of information, the KL part counts how many nats the code carries about the picture. β sets the price per nat.",
      "Two extensions are used a lot. Give the encoder and the decoder the label as well, and you can order a digit of your choice (**conditional** VAE). Or allow only codes from a fixed list, so that a picture becomes a short row of numbers, like words (**VQ-VAE**). A transformer can then learn to write pictures or sound in the way that it writes text.",
    ],
  },
  {
    slug: "gans", title: "Generative adversarial networks (GANs)", chapter, minutes: 15, also: ["gan", "generator", "discriminator", "critic", "mode collapse", "adversarial training", "conditional gan", "pix2pix", "wasserstein gan", "fid"],
    summary: "Two networks in competition: one makes fakes, the other tries to spot them.",
    idea: {
      what: "Generative adversarial networks are pairs of networks that compete: one invents data, and the other tries to tell the inventions from real data. Each one gets better because the other does.",
      problem: "How do you tell a network that its invented face looks wrong? Comparing it with a real photo pixel by pixel does not help, because there is no right answer for a face that does not exist. You would need a judge who says “this does not look real” and can point out why. So train the judge as well.",
      example: {
        say: "The critic gives each fake a chance of being real. The loss of each player is the surprise, −ln of the chance it hoped for.",
        table: { head: ["Critic says “real” with", "Loss of the forger", "Loss of the critic", "Who is winning"], rows: [["10%", "2.30", "0.11", "the critic"], ["50%", "0.69", "0.69", "nobody"], ["90%", "0.11", "2.30", "the forger"]] },
        then: "What is good for one is bad for the other. At 50% the critic can only guess, and the fakes are as good as they can get for this critic.",
      },
      words: [
        { term: "Generator", means: "the forger. It turns random numbers into data." },
        { term: "Discriminator (critic)", means: "the judge. It says how real something looks." },
        { term: "Adversarial", means: "in competition with each other." },
        { term: "Mode collapse", means: "the generator makes only a few kinds of things, because they are enough to fool the critic." },
      ],
    },
    intuition: ["A forger paints fakes. A critic tries to tell them from real paintings. Each mistake teaches the critic, and each fake that is caught teaches the forger. If both keep improving, the fakes end up as good as the originals. The forger never sees a real painting, only the critic's reactions."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "random numbers" }, { t: "generator", tone: "goal" }, { t: "fake" }, { t: "critic", s: "also sees real data", tone: "neg" }, { t: "real or fake?" }], back: "which way would have fooled it more?" }, say: "The slope of the critic's verdict travels back through the critic into the generator." },
    ],
    bench: "Real points lie in a few crowds on a ring. Two small networks compete in front of you.",
    experiments: [
      { try: "Two crowds, equal learning rates.", set: { k: 2, lrG: 0.003, lrD: 0.003, critic: 1, playing: true }, see: "Both crowds are covered evenly, and the critic ends up right only about half the time. It is guessing." },
      { try: "Now five crowds.", set: { k: 5, lrG: 0.003, lrD: 0.003, critic: 1, playing: true }, see: "Slower and less even, with some points on the way between crowds. The generator chases, and the critic keeps moving." },
      { try: "Give the generator a much higher learning rate than the critic.", set: { k: 5, lrG: 0.01, lrD: 0.001, critic: 1, playing: true }, see: "The generator throws its points at whatever the critic likes just now, then jumps elsewhere. Most crowds are never covered at the same time: **mode collapse**." },
      { try: "Give the critic three lessons for each one of the generator.", set: { k: 5, lrG: 0.002, lrD: 0.004, critic: 3, playing: true }, see: "The critic stays ahead and is right far more often than chance. The generator still settles on some crowds and neglects others. Balance is hard, and no loss curve tells you that you have it." },
    ],
    hood: [
      "**1. Draw random numbers** and let the generator turn them into a batch of fakes.",
      "**2. Teach the critic:** real examples should get a 1, fakes a 0. This is an ordinary yes or no task.",
      "**3. Freeze the critic for a moment.**",
      "**4. Make new fakes and ask the critic.** The generator wants to hear “real”.",
      "**5. Send the blame through the critic into the generator.** The critic's slope tells it which change would have looked more real. Only the generator is updated.",
      "**6. Repeat, taking turns.** Neither should get too far ahead: a perfect critic gives no useful hints, and a weak one is fooled by anything.",
      "**On the bench**, each half-step uses 24 real and 24 fake points.",
    ],
    maths: [
      { say: "The critic $D$ wants to say 1 for real data and 0 for fakes. That is ordinary logistic regression with a deeper network:", tex: "\\mathcal{L}_D = -\\ln D(x) - \\ln\\big(1-D(G(z))\\big)", where: [["D(x)", "the chance that the critic gives to a real example"], ["G(z)", "a fake made from the random numbers $z$"]] },
      { say: "The generator $G$ wants its fakes to be called real:", tex: "\\mathcal{L}_G = -\\ln D(G(z))" },
      { say: "If the generator were perfect, the best critic could only guess:", tex: "D^*(x) = \\frac{p_{\\text{real}}(x)}{p_{\\text{real}}(x)+p_{\\text{fake}}(x)} = \\tfrac12", where: [["D^*", "the best possible critic"], ["p_{\\text{real}}, p_{\\text{fake}}", "how common $x$ is among real and fake data"]] },
    ],
    code: "# critic\nloss_d = bce(D(real), ones) + bce(D(G(z).detach()), zeros)\nloss_d.backward(); opt_d.step(); opt_d.zero_grad()\n\n# generator: same critic, opposite wish\nloss_g = bce(D(G(z)), ones)\nloss_g.backward(); opt_g.step(); opt_g.zero_grad()",
    detail: {
      use: ["One quick pass has to be enough: enlarging pictures or video, live filters.", "As an additional judge in other models, to make results sharper."],
      avoid: ["Your first generative model. Diffusion is much easier to train.", "The results must cover all kinds of cases. GANs tend to leave some out.", "Making pictures of real people without their consent. It is easy to do, and it does harm."],
      mistakes: [
        { see: "All results look alike.", fix: "That is mode collapse. Try a Wasserstein loss with gradient penalty, let the critic compare whole batches, or lower the generator's learning rate." },
        { see: "The critic is always right and the generator stops learning.", fix: "The critic is too strong. Train it less often, make it smaller, or add noise to its inputs." },
        { see: "The losses say nothing about the quality.", fix: "That is normal here. Look at samples regularly and measure the FID on a fixed number of them." },
      ],
    },
    practice: ["From about 2015 to 2021, GANs made the most convincing artificial faces. Diffusion models have since replaced them for most pictures, because their training is a plain regression that does not wobble. GANs remain useful where speed counts, since they need a single pass: for enlarging pictures, for example, or as an extra critic in other models."],
    quiz: [
      { q: "The critic is right 50% of the time. What does that mean?", options: ["The critic is broken", "It cannot tell fakes from real data any more", "Either is possible, so look at the fakes"], answer: 2, why: "Guessing is the goal, but an untrained or collapsed critic guesses too. The number alone does not tell you which." },
      { q: "Why does mode collapse happen?", options: ["It only has to fool the critic, not cover everything", "Too little noise at the input, so variety dies", "The critic memorises every real picture it sees"], answer: 0, why: "A few convincing fakes satisfy the loss. Nothing in it counts what is missing." },
    ],
    deeper: [
      "With a perfect critic, the original loss measures the **Jensen–Shannon divergence** between real and fake data. If the two do not overlap, that is flat, and the generator gets no slope. The **Wasserstein** version measures instead how far the fakes would have to be moved, which has a useful slope everywhere, provided the critic is kept smooth, for instance with a gradient penalty.",
      "If both networks also get to know the class, you can say what is to be made (**conditional** GAN). If the generator gets a picture, it learns to translate: sketches into photos, summer into winter. To compare generators one uses the **FID**: how far apart are real and invented pictures, seen through the features of a trained network? It can only be compared for the same number of pictures.",
    ],
  },
  {
    slug: "diffusion-models", title: "Diffusion models", chapter, minutes: 14, also: ["diffusion", "ddpm", "ddim", "score matching", "denoising diffusion", "image generation", "flow matching", "noise schedule", "sampling steps"],
    summary: "Create pictures by removing noise step by step.",
    idea: {
      what: "Diffusion models are networks that learn to remove a little noise from a spoiled picture. To invent a picture, they start from pure noise and clean it up again and again, until something new appears.",
      problem: "Making a picture in one go is hard, since a single pass has to get everything right at once. GANs try it and are difficult to train. Removing a little noise is easy, though, and you can practise it without end: take any photo, add noise yourself, and you know the right answer.",
      example: {
        say: "One pixel has the value 5, and the noise drawn for it is −1. The more time passes, the smaller the share of the picture and the larger the share of the noise. The factors are chosen so that their squares add up to 1.",
        table: { head: ["Time", "Picture × noise mix", "What the network sees"], rows: [["start", "1 × 5 + 0 × (−1)", "5.0"], ["early", "0.8 × 5 + 0.6 × (−1)", "3.4"], ["late", "0.6 × 5 + 0.8 × (−1)", "2.2"], ["end", "0 × 5 + 1 × (−1)", "−1.0"]] },
        then: "The network sees 3.4 and has to guess the noise, −1. If it is right, you can work out the clean value: (3.4 + 0.6) ÷ 0.8 = 5. At the end nothing of the picture is left. That is where inventing begins.",
      },
      words: [
        { term: "Noise", means: "random numbers from a bell curve, added to every pixel." },
        { term: "Forward process", means: "spoiling a picture step by step. Nothing is learned here." },
        { term: "Reverse process", means: "cleaning up step by step. This is what the network learns." },
        { term: "Noise schedule", means: "the plan of how much picture is left at each time." },
        { term: "Sampling steps", means: "how many times the network cleans up when it invents a picture." },
      ],
    },
    intuition: ["Drop ink into water. It spreads until the water is evenly grey, and nobody can undo that in one go. But if you had a film of it, frame by frame, each frame would differ only a little from the one before. Going back one frame is an easy task, and many easy tasks lead all the way back."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Picture", tone: "goal" }, { t: "a little noise" }, { t: "more noise" }, { t: "Pure noise", tone: "neg" }], back: "learned: one small step back" }, say: "The way to the right needs no learning. The way back is learned, one small step at a time." },
    ],
    bench: "Pictures are too large to draw as points, so here each “picture” is a point with two numbers, and the data lies on a smile. The rest is the real procedure.",
    experiments: [
      { try: "Add noise, and move the time.", set: { way: "spoil", kind: "faces", at: 0.4 }, see: "The eyes and the mouth melt into a cloud. At the end, orange and blue are mixed completely, and all knowledge of the data is gone." },
      { try: "Create 160 new points in 20 steps.", set: { way: "create", kind: "faces", steps: 20, at: 1, guide: 0, random: true }, see: "Move “How far along” from 0 to the end. The cloud first decides on the rough place, then on the details. This order can be seen in image generators too." },
      { try: "Do it in a single step.", set: { way: "create", kind: "faces", steps: 1, at: 1, guide: 0, random: true }, see: "All points land in the middle, where there is no data at all. From pure noise, the best single guess is the average of everything, which is why such pictures would be a blur." },
      { try: "Ask for the eyes.", set: { way: "create", kind: "faces", steps: 20, at: 1, guide: 1, random: true }, see: "Now the points end up on the orange part. A text prompt does the same: it pulls every step towards pictures that fit the words." },
    ],
    hood: [
      "**Training.** **1.** Take a real picture and draw a random time.",
      "**2. Add the amount of noise** that belongs to this time. One formula does it in a single step.",
      "**3. Show the network** the spoiled picture and the time, and let it guess the noise.",
      "**4. Compare** with the noise you really added, and train. It is plain regression.",
      "**Inventing.** **5.** Start with pure noise.",
      "**6. Guess the noise**, work out what the clean picture might be, and go a small step in that direction.",
      "**7. Repeat** 20 to 50 times with less and less noise.",
      "**The bench does not use a network.** For such a small data set, the best possible guess can be worked out exactly: an average of all data points, weighted by how likely each could have led to this noisy one. This perfect solution has a surprising flaw: it can only give back the data it knows, slightly blurred. A real model invents something new because it is not perfect and smooths between the examples.",
    ],
    maths: [
      { say: "Mix the picture $x_0$ with noise $\\varepsilon$. The share $\\bar\\alpha_t$ falls from 1 to 0 as time goes on:", tex: "x_t = \\sqrt{\\bar\\alpha_t}\\;x_0 + \\sqrt{1-\\bar\\alpha_t}\\;\\varepsilon, \\qquad \\varepsilon\\sim\\mathcal{N}(0,1)", where: [["x_0", "the clean picture"], ["x_t", "the spoiled picture at time $t$"], ["\\bar\\alpha_t", "the share of the picture that is left"], ["\\varepsilon", "the noise"]] },
      { say: "Training is plain regression: guess the noise that was added.", tex: "\\mathcal{L} = \\mathbb{E}\\,\\lVert \\varepsilon - \\varepsilon_\\theta(x_t,\\,t)\\rVert^2", where: [["\\varepsilon_\\theta", "the network's guess of the noise"]] },
      { say: "Knowing the noise, you know the best guess of the clean picture:", tex: "\\hat x_0 = \\frac{x_t - \\sqrt{1-\\bar\\alpha_t}\\;\\varepsilon_\\theta}{\\sqrt{\\bar\\alpha_t}}", where: [["\\hat x_0", "the best guess of the clean picture at this moment"]] },
      { say: "Take one step back: mix the guess with a little less noise than before.", tex: "x_{t-1} = \\sqrt{\\bar\\alpha_{t-1}}\\;\\hat x_0 + \\sqrt{1-\\bar\\alpha_{t-1}}\\;\\varepsilon_\\theta" },
    ],
    code: `def training_step(model, x0):
    t = torch.rand(len(x0), 1, 1, 1)                 # a random amount of noise
    keep = torch.cos(t * torch.pi / 2) ** 2          # from 1 down to 0
    noise = torch.randn_like(x0)
    x_t = keep.sqrt() * x0 + (1 - keep).sqrt() * noise
    return ((model(x_t, t) - noise) ** 2).mean()     # guess the noise`,
    detail: {
      use: ["Pictures, sound and video of high quality and variety.", "Training has to be calm and predictable.", "Repairing or completing: fill in a part of a picture that fits the rest."],
      avoid: ["An answer is needed in a few milliseconds. Use a GAN or a distilled version with one to four steps.", "Text. There, models that write word by word are still ahead."],
      mistakes: [
        { see: "Results are blurred.", fix: "Too few steps, or training stopped too early. Try more steps first, that costs nothing to test." },
        { see: "The model gives back training pictures.", fix: "The same picture was in the data many times. Remove duplicates before training." },
        { see: "Very dark or very bright pictures never come out.", fix: "The noise plan does not quite reach pure noise in training, so a trace of the brightness was always visible. Adjust the end of the plan." },
      ],
      compare: { head: ["", "VAE", "GAN", "Diffusion"], rows: [["Training", "calm", "touchy", "calm"], ["Sharpness", "soft", "sharp", "sharp"], ["Variety", "good", "gaps are common", "very good"], ["Passes per picture", "1", "1", "20 to 50, fewer if distilled"]] },
    },
    practice: ["Most image and video generators work like this. The network is a U-Net or, today mostly, a transformer over patches of the picture. The same method designs proteins, plans movements of robots and cleans up sound recordings."],
    quiz: [
      { q: "What is the network trained to do?", options: ["Tell real pictures from invented ones", "Guess the noise in a noisy picture", "Draw a picture in one go"], answer: 1, why: "It is ordinary regression with a known answer, since we added the noise ourselves. This is why training is so much calmer than with a GAN." },
      { q: "You ask for a picture in a single step from pure noise. What do you get?", options: ["A sharp picture, only much faster to make", "Something like the average of all pictures", "A random real picture from the training set"], answer: 1, why: "In pure noise there is no hint of any particular picture. The best single guess is the middle of everything." },
    ],
    deeper: ["The direction from the noisy point to the guess is, up to a factor, the slope of the logarithm of the probability, called the **score**. So the model learns in which direction data gets more likely. With fresh noise in each step, this is a random walk (DDPM). Without it, it is a fixed path that needs fewer steps (DDIM). **Flow matching** learns straight paths from noise to data, which is simpler and now common. **Distilled** versions get along with one to four steps."],
  },
  {
    slug: "latent-diffusion", title: "Latent diffusion (from text to picture)", chapter, minutes: 14, also: ["stable diffusion", "text to image", "classifier-free guidance", "guidance scale", "cfg", "negative prompt", "image prompt", "diffusion transformer", "dit", "clip text encoder"],
    summary: "Clean up a small code and not the pixels, and let a text steer every step.",
    idea: {
      what: "Latent diffusion is diffusion that works on a small code of the picture instead of its pixels. An autoencoder makes the code and turns it back into a picture at the end, and a text can steer the cleaning.",
      problem: "A picture of 512 × 512 pixels in three colours has 786,432 numbers, and a diffusion model has to go through all of them 20 to 50 times. That is slow and expensive. Besides, so far the model invents whatever it likes. You want it to be fast, and to draw what you ask for.",
      example: {
        say: "First the speed: Stable Diffusion's code for such a picture has 64 × 64 × 4 = 16,384 numbers, 48 times fewer. Then the wish. In every step the network guesses twice, once without the text and once with it. Say it guesses 2 without and 3 with the text for some number. **Guidance** exaggerates the difference.",
        table: { head: ["Guidance", "Calculation", "Used"], rows: [["0", "2 + 0 × (3 − 2)", "2: the text is ignored"], ["1", "2 + 1 × (3 − 2)", "3: as the text says"], ["3", "2 + 3 × (3 − 2)", "5: exaggerated"], ["7.5", "2 + 7.5 × (3 − 2)", "9.5: strongly exaggerated"]] },
        then: "With guidance around 5 to 8, pictures follow the text clearly. Far higher values give harsh colours, and all results look alike.",
      },
      words: [
        { term: "Latent", means: "the small code of a picture, made by an autoencoder." },
        { term: "Prompt", means: "the text that says what you want to see." },
        { term: "Text encoder", means: "a language model that turns the prompt into vectors the image network can use." },
        { term: "Guidance scale", means: "how much the effect of the prompt is exaggerated." },
        { term: "Negative prompt", means: "a second text for what you do not want. It takes the place of “no text”." },
      ],
    },
    intuition: ["An architect does not design a house brick by brick. They work on a small sketch and change it until it is right, while you stand next to them and say what you would like. Only then is the house built from the sketch. The code is the sketch, your prompt is what you say, and the decoder is the builder."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Noise", s: "64 × 64 × 4" }, { t: "Clean up", s: "20 to 50 times", tone: "neg" }, { t: "Finished code", tone: "pos" }, { t: "Decoder", s: "once" }, { t: "Picture", s: "512 × 512 × 3", tone: "goal" }] }, say: "All the repeated work is done on the small code. The prompt is looked at in every cleaning step, through attention." },
      { d: { kind: "bars", items: [{ t: "Numbers in the picture", v: 786432, note: "786,432", tone: "neg" }, { t: "Numbers in the code", v: 16384, note: "16,384", tone: "goal" }] }, say: "The code is 48 times smaller. This made it possible to run image generators on a home computer." },
    ],
    bench: "The same procedure in miniature. Letters of 12 × 12 pixels are squeezed into a few numbers, and the diffusion happens there. The code table shows what is really being cleaned.",
    experiments: [
      { try: "Ask for an X and move **How far along** from 0 to the end.", set: { dims: 8, wish: "X", guide: 1, rounds: 20, at: 0 }, see: "At 0 the code is pure noise, and the decoder makes some smudge of it. Then strokes appear, and at the end there are eight slightly different X's." },
      { try: "Set the guidance to 0.", set: { dims: 8, wish: "X", guide: 0, rounds: 20, at: 1 }, see: "The wish is ignored. All four letters turn up, and only about 30% are an X." },
      { try: "Exaggerate: guidance 8.", set: { dims: 8, wish: "X", guide: 8, rounds: 20, at: 1 }, see: "All are X's, and the variety falls from 3.0 to 2.4. This is the price of following the wish more strictly." },
      { try: "Squeeze each picture into only 2 numbers.", set: { dims: 2, wish: "X", guide: 1, rounds: 20, at: 1 }, see: "The code keeps only 31% of the detail, so even perfect diffusion ends in a blur. The autoencoder sets the limit on quality." },
      { try: "Clean up in a single step.", set: { dims: 8, wish: "X", guide: 1, rounds: 1, at: 1 }, see: "You get the same average X eight times. The variety is almost 0. The differences come from the many small steps." },
    ],
    hood: [
      "**1. Train an autoencoder** on many pictures. It turns a picture into a small code and back. This is done once.",
      "**2. Turn the prompt into vectors** with a trained text encoder.",
      "**3. Start with random numbers** in the shape of a code.",
      "**4. Guess the noise twice:** once with the prompt and once with an empty one.",
      "**5. Exaggerate the difference** by the guidance scale.",
      "**6. Take one cleaning step** on the code. Repeat from step 4.",
      "**7. Decode** the finished code into a picture.",
      "**How can one network guess with and without text?** In training, the text is simply left out for about one picture in ten. So the network learns both.",
      "**On the bench**, the squeezing is done by principal components and the cleaning by the exact best guess. Both are learned networks in real systems.",
    ],
    maths: [
      { say: "Squeeze the picture into a code, and spoil the code, not the picture:", tex: "z_0 = e(x), \\qquad z_t = \\sqrt{\\bar\\alpha_t}\\,z_0 + \\sqrt{1-\\bar\\alpha_t}\\,\\varepsilon", where: [["e", "the encoder of the autoencoder"], ["z_0", "the clean code"], ["\\bar\\alpha_t", "the share of the code that is left at time $t$"], ["\\varepsilon", "the noise"]] },
      { say: "Exaggerate what the prompt changes (**classifier-free guidance**):", tex: "\\varepsilon = \\varepsilon_\\theta(z_t) + w\\,\\big(\\varepsilon_\\theta(z_t,c)-\\varepsilon_\\theta(z_t)\\big)", where: [["c", "the prompt, as vectors"], ["w", "the guidance scale"], ["\\varepsilon_\\theta(z_t)", "the guess without the prompt"]] },
      { say: "At the very end, decode once:", tex: "x = d(z_0)", where: [["d", "the decoder"]] },
    ],
    code: "import torch\nfrom diffusers import AutoPipelineForText2Image\n\npipe = AutoPipelineForText2Image.from_pretrained(\n    \"stabilityai/stable-diffusion-xl-base-1.0\", torch_dtype=torch.float16).to(\"cuda\")\n\nimage = pipe(\"a red bicycle leaning on a blue wall, morning light\",\n             negative_prompt=\"blurry\",\n             num_inference_steps=30,          # cleaning steps\n             guidance_scale=6.0,              # how strictly to follow the text\n             generator=torch.manual_seed(7)   # same seed, same picture\n             ).images[0]\nimage.save(\"bicycle.png\")",
    detail: {
      use: ["Pictures from text on ordinary hardware.", "Changing a picture: start from its code with some noise instead of pure noise.", "Your own style or product, taught with a few pictures and a small add-on (LoRA)."],
      avoid: ["Exact writing, counts or technical drawings. Newer models do better, but check every result.", "Pictures of real people or in the style of living artists without permission. Read the licence and the law that applies to you.", "Evidence. An invented picture documents nothing."],
      mistakes: [
        { see: "Harsh colours, and everything looks the same.", fix: "The guidance is too high. Go down to between 4 and 7." },
        { see: "The picture ignores part of the prompt.", fix: "Put the most important thing first, be concrete, and raise the guidance a little. Older text encoders also cut off long prompts." },
        { see: "Small faces and letters look broken.", fix: "They are only a few code numbers large. Make the picture larger, or have that region redrawn at a larger size." },
        { see: "You cannot get yesterday's picture again.", fix: "Save the seed, the model version and all settings together with the picture." },
      ],
      compare: { head: ["", "Diffusion on pixels", "Latent diffusion"], rows: [["Numbers per step, 512 × 512", "786,432", "16,384"], ["Needs an autoencoder", "no", "yes"], ["Limit on fine detail", "none", "what the decoder can restore"]] },
    },
    practice: ["Stable Diffusion made this method popular in 2022. Since then the U-Net has largely been replaced by transformers that work on patches of the code (**diffusion transformers**). Video generators do the same with codes that also reach over time. When you compare tools, look at three settings that all of them have in some form: steps, guidance and seed."],
    quiz: [
      { q: "Why does the diffusion work on a code and not on the pixels?", options: ["The code has far fewer numbers, so steps are cheaper", "Codes keep the picture secret, which the prompt needs", "Pixels cannot be noised and denoised in steps"], answer: 0, why: "In Stable Diffusion it is 48 times fewer. The decoder turns the code into pixels only once, at the end." },
      { q: "What does a high guidance value do?", options: ["It follows the prompt more closely, with less variety", "The result is computed in fewer steps", "It makes the picture larger and sharper overall"], answer: 0, why: "It exaggerates what the prompt changes. If it is set too high, pictures become harsh and all look alike." },
    ],
    deeper: ["Guidance costs a second pass per step, so it halves the speed. **Guidance distillation** trains a network that gives the exaggerated result in one pass. Some models are even trained to need just one to four steps. In theory, guidance with $w>1$ does not draw from the true distribution of pictures for the prompt, but from a sharpened version, in which typical pictures are more common than in reality. This is why invented people look so average and so tidy. A variant applies guidance only in the middle of the process and keeps more variety."],
  },
];
