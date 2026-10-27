import express from "express";

import routes from "./routes/index.js";
import { notFound } from "./middleware/not-found.js";
import { errorHandler } from "./middleware/error-handler.js";

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => {
    return res.status(200).json({ status: "ok" });
});

app.use("/api/v1", routes);

app.use(notFound);
app.use(errorHandler);

export default app;