import { handleRecordRequest } from "@/lib/crud";

type Context = {
    params: Promise<{ entity: string }>;
};

async function handle(request: Request, context: Context) {
    const { entity } = await context.params;
    return handleRecordRequest(request, entity);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
