import { useMemo } from "react";
import { dataset, flatten, makeNet, optInit, rng, trainEpoch, type Net, type Shape } from "@/domains/ai/lib/ml";

/** A small network, trained in the browser when the lab opens. `size` is the width of its two hidden layers. */
export function useTrained(shape: Shape, size: number, epochs: number): Net {
  return useMemo(() => {
    const net = makeNet([2, size, size, 1], "tanh", 8);
    const o = optInit(flatten(net).length);
    const r = rng(2);
    const data = dataset(shape, 100, 0.06, 31).map((q) => ({ x: [q.x, q.y], y: q.c }));
    for (let i = 0; i < epochs; i++) trainEpoch(net, o, data, { opt: "adam", lr: 0.02 }, r);
    return net;
  }, [shape, size, epochs]);
}
