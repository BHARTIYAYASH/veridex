import { connect } from "./db.js";
import { app } from "./app.js";
const close = await connect();
const port = Number(process.env.PORT || 4178);
const server = app.listen(port, "127.0.0.1", () =>
  console.log("Veridex http://127.0.0.1:" + port),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => server.close(close));
