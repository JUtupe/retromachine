import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Res,
  StreamableFile,
} from "@nestjs/common";
import type { Response } from "express";
import { PrismaService } from "../../prisma/prisma.service";

/**
 * Open to everybody, because `<img>` cannot send the access token. The random id
 * is known only to those who got it from the API.
 */
@Controller("organization-logos")
export class OrganizationLogoController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(":id")
  async get(
    @Param("id") id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const logo = await this.prisma.organizationLogo.findUnique({
      where: { id },
    });
    if (!logo) throw new NotFoundException();

    response.set({
      // A new logo gets a new id, so this address never changes its content.
      "Cache-Control": "public, max-age=31536000, immutable",
      // Helmet allows only the same origin, and organizations have their own.
      "Cross-Origin-Resource-Policy": "same-site",
    });
    return new StreamableFile(logo.image, { type: "image/png" });
  }
}
