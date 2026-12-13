using Microsoft.AspNetCore.Mvc;

namespace AuditService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuditController : ControllerBase
{
    private static readonly List<string> Logs = ["System initialized"];

    [HttpGet]
    public IActionResult Get() => Ok(Logs);

    [HttpPost]
    public IActionResult Post([FromBody] string action)
    {
        Logs.Insert(0, $"{DateTime.UtcNow:HH:mm:ss} UTC - {action}");
        return Ok(Logs);
    }
}
