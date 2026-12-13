import { listBlogs } from "../../../lib/backend-cms";
import { BlogsClient } from "./BlogsClient";

export default async function BlogsPage() {
  const blogs = await listBlogs();
  return <BlogsClient initialBlogs={blogs} />;
}
