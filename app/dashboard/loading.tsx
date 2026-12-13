export default function DashboardLoading() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div
        className="card"
        style={{
          height: "108px",
          background:
            "linear-gradient(90deg, rgba(30,41,59,0.55) 25%, rgba(51,65,85,0.45) 50%, rgba(30,41,59,0.55) 75%)",
          backgroundSize: "200% 100%",
          animation: "pulse 1.5s ease-in-out infinite",
        }}
      />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "18px" }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="card"
            style={{
              height: "112px",
              opacity: 0.7,
            }}
          />
        ))}
      </div>
      <div
        className="card"
        style={{
          height: "320px",
          opacity: 0.65,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-muted)",
          fontSize: "13px",
        }}
      >
        Loading workspace data from TrustValue API...
      </div>
    </div>
  );
}
