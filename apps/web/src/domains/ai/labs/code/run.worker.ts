import * as clustering from "@/domains/ai/lib/clustering";
import * as deep from "@/domains/ai/lib/deep";
import * as jepa from "@/domains/ai/lib/jepa";
import * as maths from "@/domains/ai/lib/maths";
import * as methods from "@/domains/ai/lib/methods";
import { FILMS, ratings } from "@/domains/ai/lib/classical";
import * as ml from "@/domains/ai/lib/ml";
import * as modern from "@/domains/ai/lib/modern";
import * as research from "@/domains/ai/lib/research";
import * as robot from "@/domains/ai/lib/robot";
import * as story from "@/domains/ai/lib/story";
import * as tensor from "@/domains/ai/lib/tensor";
import * as texts from "@/domains/ai/lib/texts";
import * as transformer from "@/domains/ai/lib/transformer";
import * as words from "@/domains/ai/lib/words";
import { serve } from "@/labs/kit/serve";
import * as pictures from "../pictures";

serve({ ...tensor, ...transformer, ...texts, ...jepa, ...robot, ...research, ...clustering, ...maths, ...methods, ...deep, ...modern, FILMS, ratings, ...ml, ...words, ...story, ...pictures });
