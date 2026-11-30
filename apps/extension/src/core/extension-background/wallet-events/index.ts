import type { PagePorts } from "@/core/extension-background/page-port";
import type {
	PegasusEventProtocolMap,
	WalletProviderEventPayload,
} from "@/core/extension-background/transport";
import type { EventProtocolListeners } from "@/helpers/background";

export type WalletBroadcastEventName = Exclude<
	keyof PegasusEventProtocolMap,
	EventProtocolListeners.ExtensionEvent
>;

export type ReadConnectedOrigins = () => readonly string[] | null;

export class WalletEventBroadcaster {
	private lastConnected: ReadonlySet<string> = new Set();

	constructor(
		private readonly pages: PagePorts,
		private readonly readConnectedOrigins: ReadConnectedOrigins,
	) {}

	emit(event: WalletBroadcastEventName, payload: WalletProviderEventPayload = {}): void {
		const connected = this.readConnectedOrigins();
		const recipients = new Set([...this.lastConnected, ...(connected ?? [])]);

		if (connected !== null) this.lastConnected = new Set(connected);

		this.pages.emit(event, payload, recipients);
	}
}

let broadcaster: WalletEventBroadcaster | null = null;

export function initWalletEventBroadcaster(
	pagePorts: PagePorts,
	readConnectedOrigins: ReadConnectedOrigins,
): void {
	broadcaster = new WalletEventBroadcaster(pagePorts, readConnectedOrigins);
}

export function emitWalletEvent(
	event: WalletBroadcastEventName,
	payload: WalletProviderEventPayload = {},
): void {
	broadcaster?.emit(event, payload);
}
