import { apiGroups } from '$lib/server/docs-data';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	// Metadata saja — tidak ada data pengguna atau rahasia.
	return { apiGroups };
};
