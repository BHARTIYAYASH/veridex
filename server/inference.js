import { check } from "./validation.js";
const optionsForCPU = {
  cache_dir: ".cache/ai",
  dtype: "q8",
  session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 },
};
const modelName = "Xenova/mobilebert-uncased-mnli";
let loading;
async function load() {
  const { AutoTokenizer, AutoModelForSequenceClassification } =
    await import("@huggingface/transformers");
  const options = {
    ...optionsForCPU,
    revision: "8b0ea66ab7b190bba77418ba03b67d69cfc9a1ee",
  };
  const tokenizer = await AutoTokenizer.from_pretrained(modelName, options);
  const model = await AutoModelForSequenceClassification.from_pretrained(
    modelName,
    options,
  );
  return { tokenizer, model };
}
export function classify(logits, labels) {
  const weights = Array.from(logits, (x) => Math.exp(x - Math.max(...logits)));
  const peak = Math.max(...weights);
  const score = peak / weights.reduce((a, b) => a + b);
  const label = labels[weights.indexOf(peak)].toLowerCase();
  const stance =
    score < 0.78
      ? "Unclear"
      : { entailment: "Supports", contradiction: "Challenges" }[label] ||
        "Unclear";
  return { stance, score: Math.round(100 * score), label };
}
let encoder;
async function similarities(statement, passages) {
  if (!encoder) {
    const { pipeline } = await import("@huggingface/transformers");
    encoder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", {
      ...optionsForCPU,
      revision: "751bff37182d3f1213fa05d7196b954e230abad9",
    });
  }
  const embed = async (values) =>
    (await encoder(values, { pooling: "mean", normalize: true })).tolist();
  const [query] = await embed([statement]);
  const scores = [];
  for (let i = 0; i < passages.length; i += 6) {
    const vectors = await embed(passages.slice(i, i + 6));
    for (const v of vectors)
      scores.push(v.reduce((sum, x, j) => sum + x * query[j], 0));
  }
  return scores;
}
let running = false;
export async function analyze(statement, passages, rankOnly = false) {
  check(
    typeof statement === "string" &&
      statement.trim() &&
      statement.length <= 180,
    "Enter a short statement.",
  );
  check(
    Array.isArray(passages) &&
      passages.length > 0 &&
      passages.length <= (rankOnly ? 200 : 20) &&
      passages.every((p) => typeof p === "string") &&
      passages.join("").length <= 32000 &&
      passages.every(
        (p) => typeof p === "string" && p.trim() && p.length <= 1000,
      ),
    rankOnly
      ? "Rank up to 200 sentences within a 32,000 character section."
      : "Select 1 to 20 passages of up to 1,000 characters each.",
  );
  check(!running, "Another local analysis is running. Try again shortly.", 429);
  running = true;
  try {
    const relevance = await similarities(statement, passages);
    if (rankOnly) return { relevance };
    loading ??= load().catch((err) => {
      loading = null;
      throw err;
    });
    const { tokenizer, model } = await loading;
    const results = [];
    for (const passage of passages) {
      const input = tokenizer(passage, { text_pair: statement.trim() });
      if (input.input_ids.dims[1] > 512) {
        results.push({ stance: "Unclear", label: "too long", score: null });
        continue;
      }
      const { logits } = await model(input);
      results.push(classify(logits.data, model.config.id2label));
    }
    return {
      model: modelName,
      results: results.map((result, index) => ({
        ...result,
        relevance: relevance[index],
      })),
    };
  } catch (error) {
    console.error("Local model error:", error.message);
    check(
      false,
      "Local analysis is unavailable. Run npm run check:ai with internet access to prepare the model, then retry.",
      503,
    );
  } finally {
    running = false;
  }
}
