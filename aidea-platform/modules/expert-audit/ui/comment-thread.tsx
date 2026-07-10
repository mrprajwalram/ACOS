export type ReviewComment = {
  id: string;
  author: string;
  createdAt: string;
  body: string;
};

export function CommentThread({ comments }: { comments: ReviewComment[] }) {
  if (comments.length === 0) {
    return <p className="text-sm text-muted-foreground">No comments yet.</p>;
  }

  return (
    <ul className="space-y-3">
      {comments.map((comment) => (
        <li key={comment.id} className="rounded-md border p-3">
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium">{comment.author}</span>
            <span>{new Date(comment.createdAt).toLocaleString()}</span>
          </div>
          <p className="text-sm">{comment.body}</p>
        </li>
      ))}
    </ul>
  );
}
