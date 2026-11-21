type Props = {
  params: Promise<{ id: string }>;
};

export default async function WorkDetailPage({ params }: Props) {
  const { id } = await params;

  return (
    <main>
      <h1>Work: {id}</h1>
    </main>
  );
}