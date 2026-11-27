import { createRoute, lazyRouteComponent } from "@tanstack/react-router";

import { Route as createLayoutRoute } from "../../route";

type SecretSearch = {
	mode?: "import";
};

export const Route = createRoute({
	getParentRoute: () => createLayoutRoute,
	path: "/",
	validateSearch: (search: Record<string, unknown>): SecretSearch => ({
		mode: search.mode === "import" ? "import" : undefined,
	}),
	component: lazyRouteComponent(() => import("./index"), "AuthCreateSecretPage"),
});
