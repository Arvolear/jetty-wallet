import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type PropsWithChildren, useCallback, useMemo, useState } from "react";

import type { AccountGroupRecord } from "@/core/accounts/application/account-registry/model/account-group";
import type { AccountGroupId } from "@/core/accounts/application/account-registry/model/identifiers";
import type { RenameAccountInput } from "@/core/accounts/application/accounts-rpc/model/types";
import type { ChainId } from "@/core/chains/application/ChainRecord";
import {
	MOCK_ACCOUNT_GROUP,
	MOCK_ACCOUNT_GROUPS,
	MOCK_CHAIN,
	MOCK_CHAINS,
	MOCK_PORTFOLIO,
} from "@/mocks/world";

import { HomeContext } from "./index";

function useMockHomeValue() {
	const [selectedChainId, setSelectedChainId] = useState<ChainId>(MOCK_CHAIN.id);
	const [accountGroups, setAccountGroups] = useState<AccountGroupRecord[]>(MOCK_ACCOUNT_GROUPS);
	const [selectedAccountGroupId, setSelectedAccountGroupId] = useState<AccountGroupId>(
		MOCK_ACCOUNT_GROUP.id,
	);

	const chain = MOCK_CHAINS.find((candidate) => candidate.id === selectedChainId) ?? MOCK_CHAIN;
	const accountGroup =
		accountGroups.find((candidate) => candidate.id === selectedAccountGroupId) ?? accountGroups[0];

	const selectChain = useCallback((id: ChainId) => {
		setSelectedChainId(id);
	}, []);

	const selectAccount = useCallback((id: AccountGroupId) => {
		setSelectedAccountGroupId(id);
	}, []);

	const renameAccount = useCallback((input: RenameAccountInput) => {
		setAccountGroups((groups) =>
			groups.map((group) =>
				group.id === input.accountGroupId ? { ...group, name: input.name } : group,
			),
		);
	}, []);

	return useMemo(
		() => ({
			accountGroup,
			accountGroups,
			renameAccount,
			selectAccount,
			chain,
			chains: MOCK_CHAINS,
			selectChain,
			portfolio: MOCK_PORTFOLIO,
		}),
		[accountGroup, accountGroups, chain, renameAccount, selectChain, selectAccount],
	);
}

const mockQueryClient = new QueryClient();

export function MockHomeProvider({ children }: PropsWithChildren) {
	const value = useMockHomeValue();

	return (
		<QueryClientProvider client={mockQueryClient}>
			<HomeContext.Provider value={value}>{children}</HomeContext.Provider>
		</QueryClientProvider>
	);
}
