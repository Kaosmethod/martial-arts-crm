import { getSegments } from "@/lib/actions/marketing";
import CampaignForm from "./campaign-form";

export default async function NewCampaignPage() {
  const segments = await getSegments();
  return <CampaignForm segments={segments} />;
}
