import { example } from "./example.js";

const [europe, night, measurement, madison, paving, street] = example.sources;
export const examples = [
  example,
  {
    _id: "canopy",
    title: "More tree cover always means cooler streets",
    sources: [madison, paving, street],
    conclusion:
      "Cooling depends on canopy density and the surfaces around each tree. These studies do not establish a benefit for every street.",
  },
  {
    _id: "night",
    title: "Tree cover keeps neighborhoods cooler after dark",
    sources: [night, street, measurement],
    conclusion: "",
  },
  {
    _id: "satellite",
    title: "Satellite heat maps capture what pedestrians feel",
    sources: [measurement, { ...europe, kind: "Context" }],
    conclusion:
      "Satellite readings describe surfaces. Estimating what people feel at street level also requires air measurements.",
  },
  {
    _id: "parks",
    title: "Small parks cool nearby homes in summer",
    sources: [],
    conclusion: "",
  },
];
