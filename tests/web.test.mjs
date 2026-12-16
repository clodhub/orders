import test from "node:test";
import * as module from "../implementation/server/index.mjs";
import {checkDomain} from "./checks.mjs";
test("shared domain behaviour",()=>checkDomain("orders",module));
