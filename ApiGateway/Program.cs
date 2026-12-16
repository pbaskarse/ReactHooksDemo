var builder = WebApplication.CreateBuilder(args);
builder.Services.AddCors(options =>
{
    options.AddPolicy("GitHubPagesPolicy", policy =>
    {
        policy.WithOrigins("https://pbaskarse.github.io") // Do NOT include a trailing slash
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials(); // Required if using HttpOnly cookies / JWT cookies
    });
});
builder.Services.AddReverseProxy()
    .LoadFromConfig(builder.Configuration.GetSection("ReverseProxy"));

var app = builder.Build();
app.UseCors("GitHubPagesPolicy"); // Must be placed before UseAuthentication() and UseAuthorization()
app.MapReverseProxy();

app.Run();
