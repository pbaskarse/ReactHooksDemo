using Microsoft.AspNetCore.Mvc;

namespace NotesService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NotesController : ControllerBase
{
    private static readonly List<string> Notes = ["Microservice note 1"];

    [HttpGet]
    public IActionResult Get() => Ok(Notes);

    [HttpPost]
    public IActionResult Post([FromBody] string note)
    {
        if (string.IsNullOrWhiteSpace(note))
            return BadRequest("Note cannot be empty.");

        Notes.Add(note);
        return Ok(Notes);
    }
}
