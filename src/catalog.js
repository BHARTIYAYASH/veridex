import { example } from "./example.js";

const [europe, night, measurement, madison, paving, street] = example.sources;
export const examples = [
  {
    ...example,
    points: [
      {
        _id: "p1",
        kind: "Support",
        text: "Tree shade reduces daytime surface heat in many European cities.",
        sourceIds: [europe._id],
        parentId: null,
      },
      {
        _id: "p2",
        kind: "Counterclaim",
        text: "Cooler surfaces alone do not show that pedestrians breathe cooler air.",
        sourceIds: [measurement._id],
        parentId: "p1",
      },
      {
        _id: "p3",
        kind: "Rebuttal",
        text: "Street-level air measurements in Madison also show cooling where canopy cover is high.",
        sourceIds: [madison._id],
        parentId: "p2",
      },
      {
        _id: "p4",
        kind: "Counterclaim",
        text: "Dense canopies can retain heat at night in some climates.",
        sourceIds: [night._id],
        parentId: null,
      },
      {
        _id: "p5",
        kind: "Fallacy",
        text: "Treating one city’s canopy threshold as universal risks a hasty generalization.",
        sourceIds: [],
        parentId: "p3",
      },
    ],
  },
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
