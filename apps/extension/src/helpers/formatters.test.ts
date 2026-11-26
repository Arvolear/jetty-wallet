import { expect, test } from "bun:test";

import { groupThousands } from "./formatters";

test("groupThousands groups only the whole part", () => {
	expect(groupThousands("2.45")).toBe("2.45");
	expect(groupThousands("1000000")).toBe("1,000,000");
	expect(groupThousands("1000000.12345678")).toBe("1,000,000.12345678");
	expect(groupThousands("-1234.5")).toBe("-1,234.5");
});
