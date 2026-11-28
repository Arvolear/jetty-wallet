import type { CallResult } from "../lib/useRpcCall";

export function ResultPanel({ result }: { result: CallResult | null }) {
	if (!result) return null;

	return (
		<div
			className={
				result.ok
					? "bg-muted rounded-md p-3"
					: "border-jetty-red/30 bg-jetty-red/10 rounded-md border p-3"
			}
		>
			<p
				className={
					result.ok
						? "text-muted-foreground mb-1 text-xs font-medium"
						: "text-jetty-red mb-1 text-xs font-medium"
				}
			>
				{result.ok ? "Result" : "Error"}
			</p>
			<code className="text-xs break-all whitespace-pre-wrap">{result.text}</code>
		</div>
	);
}
