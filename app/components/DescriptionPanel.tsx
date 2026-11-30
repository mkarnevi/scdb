import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import NotesIcon from "@mui/icons-material/Notes";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Typography,
} from "@mui/material";
import { ReactNode, useId } from "react";
import AccordionHeader from "./AccordionHeader";

export default function DescriptionPanel({
  description,
  title,
  icon,
  defaultExpanded = true,
}: {
  description?: Nullable<string>;
  title?: string;
  icon?: ReactNode;
  defaultExpanded?: boolean;
}) {
  // Hooks
  const id = useId();

  // Rendering
  return (
    <>
      {!!description && (
        <Accordion defaultExpanded={defaultExpanded}>
          <AccordionSummary
            expandIcon={<ExpandMoreIcon />}
            aria-controls={`description-content-${id}`}
            id={`description-header-${id}`}
          >
            <AccordionHeader icon={icon ?? <NotesIcon />}>
              {title || "Description"}
            </AccordionHeader>
          </AccordionSummary>
          <AccordionDetails>
            <Typography
              component="div"
              variant="body1"
              style={{ whiteSpace: "pre-wrap" }}
            >
              {description}
            </Typography>
          </AccordionDetails>
        </Accordion>
      )}
    </>
  );
}
