import app from "./app.js";
import { env } from "./config/env.js";

app.listen(env.PORT, () => {
    console.log(`NOTQ Backend running on port ${env.PORT}`);
});