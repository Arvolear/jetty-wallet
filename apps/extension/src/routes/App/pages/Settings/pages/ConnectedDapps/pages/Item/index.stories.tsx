import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import type { ConnectedDappView } from "@/core/dapp-sessions/model";
import { MOCK_ACCOUNT_GROUP, MOCK_CONNECTED_DAPP } from "@/mocks/world";

import { ConnectedDappItemView } from "./components/ConnectedDappItemView";

function ConnectedDappItemStory({ initial }: { initial: ConnectedDappView }) {
	const [dapp, setDapp] = useState<ConnectedDappView>(initial);

	return (
		<ConnectedDappItemView
			accountGroupId={MOCK_ACCOUNT_GROUP.id}
			accountName={MOCK_ACCOUNT_GROUP.name}
			dapp={dapp}
			isRevoking={false}
			onRevoke={() => {}}
			onToggleMethod={(method, silent) =>
				setDapp((current) => ({
					...current,
					methodPolicy: { ...current.methodPolicy, [method]: silent },
				}))
			}
			settingMethod={null}
		/>
	);
}

const meta = {
	title: "Settings/Connected dapps/Details",
	component: ConnectedDappItemStory,
} satisfies Meta<typeof ConnectedDappItemStory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Injected: Story = {
	args: {
		initial: MOCK_CONNECTED_DAPP,
	},
};
