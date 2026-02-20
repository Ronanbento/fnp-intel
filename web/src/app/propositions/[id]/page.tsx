import { redirect } from 'next/navigation';

/**
 * Redireciona da rota legada /propositions/[id] para /proposicao/[id]
 */
export default function PropositionDetailRedirect({ params }: { params: { id: string } }) {
    redirect(`/proposicao/${params.id}`);
}
