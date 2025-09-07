using Microsoft.AspNetCore.Mvc;
using BasarStajApp.Interfaces;
using BasarStajApp.DTOs;
using BasarStajApp.Extensions;

namespace BasarStajApp.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ObjectsController : ControllerBase
    {
        private readonly IObjectService _service;

        public ObjectsController(IObjectService service)
        {
            _service = service;
        }

        [HttpGet("{id}")]
        public IActionResult GetById(int id)
        {
            var result = _service.GetById(id);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpGet]
        public IActionResult GetAll()
        {
            var result = _service.GetAll();
            return Ok(result);
        }

        [HttpPost]
        public IActionResult Add([FromBody] ObjectCreateWktDto dto)
        {
            try
            {
                var geometry = dto.Wkt.FromWkt();
                
                var createDto = new ObjectCreateDto
                {
                    Name = dto.Name,
                    Geometry = geometry
                };
                
                var result = _service.Add(createDto);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { error = "Geçersiz WKT formatı: " + ex.Message });
            }
        }

        [HttpPost("addrange")]
        public IActionResult AddRange([FromBody] List<ObjectCreateWktDto> dtos)
        {
            try
            {
                var createDtos = dtos.Select(dto => new ObjectCreateDto
                {
                    Name = dto.Name,
                    Geometry = dto.Wkt.FromWkt()
                }).ToList();
                
                var result = _service.AddRange(createDtos);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { error = "Geçersiz WKT formatı: " + ex.Message });
            }
        }

        [HttpPut("{id}")]
        public IActionResult Update(int id, [FromBody] ObjectUpdateWktDto dto)
        {
            try
            {
                var geometry = dto.Wkt.FromWkt();
                
                var updateDto = new ObjectUpdateDto
                {
                    Name = dto.Name,
                    Geometry = geometry
                };
                
                var result = _service.Update(id, updateDto);
                if (!result.Success) return NotFound(result);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { error = "Geçersiz WKT formatı: " + ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public IActionResult Delete(int id)
        {
            var result = _service.Delete(id);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }
    }
}
